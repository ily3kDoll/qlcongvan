import { useCallback, useMemo, useRef, useState } from 'react'
import type { JSX } from 'react'
import { FileText, Plus, RefreshCw, Save, Search, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { DeleteAlertModal } from '@/components/ui/delete-alert-modal'
import { Input } from '@/components/ui/input'
import {
  CatalogRelationProvider,
  type UrgencyRelationValue
} from '@/components/catalog-relation-combobox'
import {
  useCreateIncomingDocument,
  useDeleteIncomingDocument,
  useIncomingDocuments,
  useUpdateIncomingDocument
} from '@/apis/incoming-documents'
import { incomingDocumentsSchema } from '@/schemas/incoming-documents'
import { IncomingDocumentsData } from '@shared/type'
import { cn } from '@/lib/utils'
import { downloadDocx, type DocxField } from '@/lib/docx-export'
import {
  formatDate,
  getDaysDiffFromToday,
  getTodayDateInputValue,
  isValidDateInputValue,
  toDateInputValue
} from '@/lib/date'
import {
  IncomingDocumentsTable,
  type EditableIncomingDocument,
  type EditableIncomingField,
  type IncomingValidationErrors
} from './incoming-documents-table'
import {
  calculateIncomingDeadline,
  formatIncomingDocumentDeleteSummary,
  hasIncomingAssignee,
  INCOMING_RELATION_FIELDS,
  shouldAutoRecalculateIncomingDeadline,
  type IncomingRelationKey
} from './incoming-documents-utils'

const createEmptyDocument = (soDen: number): EditableIncomingDocument => ({
  id: -Date.now(),
  isNew: true,
  so_den: soDen,
  ngay_den: getTodayDateInputValue(),
  partner_id: null,
  partner_name: null,
  so_ky_hieu_goc: null,
  ngay_van_ban: null,
  type_id: null,
  type_name: null,
  trich_yeu: null,
  urgency_id: null,
  urgency_name: null,
  urgency_color: null,
  urgency_days: null,
  confidentiality_id: null,
  confidentiality_name: null,
  delivery_id: null,
  delivery_name: null,
  requirement_id: null,
  requirement_name: null,
  y_kien: null,
  department_id: null,
  department_name: null,
  people_id: null,
  people_name: null,
  han_xu_ly: null,
  ngay_hoan_thanh: null,
  ghi_chu: null
})

const getNextSoDen = (documents: IncomingDocumentsData[]): number => {
  const maxSoDen = documents.reduce(
    (max, document) =>
      typeof document.so_den === 'number' &&
      Number.isSafeInteger(document.so_den) &&
      document.so_den > max
        ? document.so_den
        : max,
    0
  )
  return maxSoDen + 1
}

const isPositiveInteger = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value > 0

const getSaveErrorMessage = (error: unknown, isNew: boolean): string => {
  const message = error instanceof Error ? error.message : String(error)

  if (
    message.includes('incoming_documents_so_den_key') ||
    message.includes('UNIQUE constraint failed: incoming_documents.so_den')
  ) {
    return 'Số đến đã tồn tại. Vui lòng nhập số khác hoặc tải lại danh sách.'
  }
  if (message.includes('value too long')) {
    return 'Một trường danh mục hoặc văn bản vượt quá độ dài tối đa cho phép.'
  }
  if (message.includes('duplicate key value') || message.includes('UNIQUE constraint failed')) {
    return 'Dữ liệu bị trùng với bản ghi đã có. Vui lòng kiểm tra lại.'
  }

  return isNew ? 'Có lỗi xảy ra khi tạo văn bản đến.' : 'Có lỗi xảy ra khi cập nhật văn bản đến.'
}

const getIncomingDocxFields = (document: IncomingDocumentsData): DocxField[] => [
  ['Số đến', document.so_den ?? ''],
  ['Ngày đến', formatDate(document.ngay_den)],
  ['Cơ quan gửi', document.partner_name ?? ''],
  ['Số, ký hiệu gốc', document.so_ky_hieu_goc ?? ''],
  ['Ngày văn bản', formatDate(document.ngay_van_ban)],
  ['Loại văn bản', document.type_name ?? ''],
  ['Trích yếu nội dung', document.trich_yeu ?? ''],
  ['Độ khẩn', document.urgency_name ?? ''],
  ['Độ mật', document.confidentiality_name ?? ''],
  ['Yêu cầu', document.requirement_name ?? ''],
  ['Ý kiến chỉ đạo', document.y_kien ?? ''],
  ['Đơn vị chủ trì', document.department_name ?? ''],
  ['Người xử lý', document.people_name ?? ''],
  ['Hạn xử lý', formatDate(document.han_xu_ly)],
  ['Ngày hoàn thành', formatDate(document.ngay_hoan_thanh)],
  ['Kết quả/Ghi chú', document.ghi_chu ?? '']
]

export function IncomingDocuments(): JSX.Element {
  const [pagination, setPagination] = useState({ page: 1, limit: 25 })
  const [keyword, setKeyword] = useState('')
  const [newDocument, setNewDocument] = useState<EditableIncomingDocument | null>(null)
  const [drafts, setDrafts] = useState<Record<number, Partial<IncomingDocumentsData>>>({})
  const [activeEditingId, setActiveEditingId] = useState<number | null>(null)
  const [validationErrors, setValidationErrors] = useState<IncomingValidationErrors>({})
  const [documentToDelete, setDocumentToDelete] = useState<EditableIncomingDocument | null>(null)
  const manualDeadlineIdsRef = useRef<Set<number>>(new Set())

  const incomingDocuments = useIncomingDocuments({
    page: pagination.page,
    limit: pagination.limit,
    keyword
  })
  const createMutation = useCreateIncomingDocument()
  const updateMutation = useUpdateIncomingDocument()
  const deleteMutation = useDeleteIncomingDocument()
  const serverDocuments = incomingDocuments.data?.data

  const documents = useMemo(
    () => (newDocument ? [newDocument, ...(serverDocuments ?? [])] : (serverDocuments ?? [])),
    [serverDocuments, newDocument]
  )

  const getDocumentWithDraft = useCallback(
    (document: EditableIncomingDocument): EditableIncomingDocument => {
      const merged = {
        ...document,
        ...(document.id && !document.isNew ? drafts[document.id] : {})
      }
      return {
        ...merged,
        ngay_den: merged.ngay_den ? toDateInputValue(merged.ngay_den) : null,
        ngay_van_ban: merged.ngay_van_ban ? toDateInputValue(merged.ngay_van_ban) : null,
        han_xu_ly: merged.han_xu_ly ? toDateInputValue(merged.han_xu_ly) : null,
        ngay_hoan_thanh: merged.ngay_hoan_thanh ? toDateInputValue(merged.ngay_hoan_thanh) : null
      }
    },
    [drafts]
  )

  const handleTaoCongVan = (): void => {
    if (newDocument) {
      toast.error('Vui lòng lưu hoặc hủy văn bản đang tạo trước.')
      return
    }
    if (incomingDocuments.isPending || incomingDocuments.isError) {
      toast.error(
        incomingDocuments.isError
          ? 'Không thể tải danh sách văn bản đến, vui lòng thử lại.'
          : 'Đang tải danh sách văn bản đến, vui lòng thử lại sau.'
      )
      return
    }

    const existingDocuments = incomingDocuments.data?.data ?? []
    const nextSoDen = getNextSoDen(existingDocuments)
    const document = createEmptyDocument(nextSoDen)
    setNewDocument(document)
    if (typeof document.id === 'number') setActiveEditingId(document.id)
  }

  const handleChange = useCallback(
    (id: number | undefined, field: EditableIncomingField, value: string | number | null): void => {
      if (typeof id === 'number') {
        if (field === 'han_xu_ly') {
          manualDeadlineIdsRef.current.add(id)
        }
        setValidationErrors((current) => {
          const rowErrors = current[id]
          if (!rowErrors?.[field] && !(field === 'ngay_den' && rowErrors?.han_xu_ly)) return current
          const next = { ...current, [id]: { ...rowErrors } }
          delete next[id][field]
          if (field === 'ngay_den') {
            delete next[id].han_xu_ly
          }
          return next
        })
      }

      const parsedValue =
        field === 'so_den'
          ? value === '' || value === null
            ? null
            : Number.isNaN(Number(value))
              ? null
              : Number(value)
          : value

      if (id === newDocument?.id) {
        if (typeof id === 'number') setActiveEditingId(id)
        setNewDocument((document) => {
          if (!document) return document
          if (field === 'ngay_den' && typeof id === 'number') {
            const nextNgayDen = typeof parsedValue === 'string' ? parsedValue : null
            const shouldRecalc = shouldAutoRecalculateIncomingDeadline({
              isManuallyEdited: manualDeadlineIdsRef.current.has(id),
              currentDeadline: document.han_xu_ly,
              previousNgayDen: document.ngay_den,
              urgencyId: document.urgency_id,
              urgencyDays: document.urgency_days
            })
            const nextDeadline = shouldRecalc
              ? calculateIncomingDeadline(nextNgayDen, document.urgency_days)
              : undefined
            return {
              ...document,
              ngay_den: nextNgayDen,
              ...(nextDeadline !== undefined ? { han_xu_ly: nextDeadline } : {})
            }
          }
          return { ...document, [field]: parsedValue }
        })
        return
      }

      if (typeof id === 'number') {
        setActiveEditingId(id)
        const sourceRow =
          field === 'ngay_den' ? serverDocuments?.find((doc) => doc.id === id) : undefined
        setDrafts((current) => {
          const currentDraft = current[id]
          if (field === 'ngay_den') {
            const nextNgayDen = typeof parsedValue === 'string' ? parsedValue : null
            const currentNgayDen =
              currentDraft && 'ngay_den' in currentDraft
                ? currentDraft.ngay_den
                : sourceRow?.ngay_den
            const currentDeadline =
              currentDraft && 'han_xu_ly' in currentDraft
                ? currentDraft.han_xu_ly
                : sourceRow?.han_xu_ly
            const currentUrgencyId =
              currentDraft && 'urgency_id' in currentDraft
                ? currentDraft.urgency_id
                : sourceRow?.urgency_id
            const currentUrgencyDays =
              currentDraft && 'urgency_days' in currentDraft
                ? currentDraft.urgency_days
                : sourceRow?.urgency_days

            const shouldRecalc = shouldAutoRecalculateIncomingDeadline({
              isManuallyEdited: manualDeadlineIdsRef.current.has(id),
              currentDeadline,
              previousNgayDen: currentNgayDen,
              urgencyId: currentUrgencyId,
              urgencyDays: currentUrgencyDays
            })
            const nextDeadline = shouldRecalc
              ? calculateIncomingDeadline(nextNgayDen, currentUrgencyDays)
              : undefined

            return {
              ...current,
              [id]: {
                ...currentDraft,
                ngay_den: nextNgayDen,
                ...(nextDeadline !== undefined ? { han_xu_ly: nextDeadline } : {})
              }
            }
          }
          return {
            ...current,
            [id]: { ...currentDraft, [field]: parsedValue }
          }
        })
      }
    },
    [newDocument?.id, serverDocuments]
  )

  const handleRelationChange = useCallback(
    (id: number | undefined, relation: IncomingRelationKey, value: UrgencyRelationValue): void => {
      const { idField, nameField } = INCOMING_RELATION_FIELDS[relation]
      const isUrgency = relation === 'urgency'
      const hasSelectedUrgency = isUrgency && value.id !== null && typeof value.days === 'number'

      if (typeof id === 'number') {
        if (hasSelectedUrgency) {
          manualDeadlineIdsRef.current.delete(id)
        }
        setValidationErrors((current) => {
          const rowErrors = current[id]
          if (
            !rowErrors?.[idField] &&
            !rowErrors?.[nameField] &&
            !(hasSelectedUrgency && rowErrors?.han_xu_ly)
          ) {
            return current
          }
          const next = { ...current, [id]: { ...rowErrors } }
          delete next[id][idField]
          delete next[id][nameField]
          if (hasSelectedUrgency) {
            delete next[id].han_xu_ly
          }
          return next
        })
      }

      const patch: Partial<IncomingDocumentsData> = {
        [idField]: value.id,
        [nameField]: value.label,
        ...(isUrgency
          ? {
              urgency_days: hasSelectedUrgency ? value.days : null,
              urgency_color: hasSelectedUrgency ? (value.color ?? null) : null
            }
          : {})
      }

      if (id === newDocument?.id) {
        if (typeof id === 'number') setActiveEditingId(id)
        setNewDocument((document) => {
          if (!document) return document
          const nextDeadline = hasSelectedUrgency
            ? calculateIncomingDeadline(document.ngay_den, value.days)
            : undefined
          return {
            ...document,
            ...patch,
            ...(nextDeadline !== undefined ? { han_xu_ly: nextDeadline } : {})
          }
        })
        return
      }

      if (typeof id === 'number') {
        setActiveEditingId(id)
        const sourceRow = hasSelectedUrgency
          ? serverDocuments?.find((doc) => doc.id === id)
          : undefined
        setDrafts((current) => {
          const currentDraft = current[id]
          const effectiveNgayDen =
            currentDraft && 'ngay_den' in currentDraft ? currentDraft.ngay_den : sourceRow?.ngay_den
          const nextDeadline = hasSelectedUrgency
            ? calculateIncomingDeadline(effectiveNgayDen, value.days)
            : undefined
          return {
            ...current,
            [id]: {
              ...currentDraft,
              ...patch,
              ...(nextDeadline !== undefined ? { han_xu_ly: nextDeadline } : {})
            }
          }
        })
      }
    },
    [newDocument?.id, serverDocuments]
  )

  const handleSave = async (row: EditableIncomingDocument): Promise<void> => {
    const rowId = row.id
    if (typeof rowId === 'number') {
      setValidationErrors((current) => {
        const next = { ...current }
        delete next[rowId]
        return next
      })
    }

    const document = getDocumentWithDraft(row)

    if (
      document.so_den !== null &&
      document.so_den !== undefined &&
      !isPositiveInteger(document.so_den)
    ) {
      if (typeof rowId === 'number') {
        setValidationErrors((current) => ({
          ...current,
          [rowId]: { so_den: 'Số đến phải là số nguyên lớn hơn 0.' }
        }))
      }
      toast.error('Số đến phải là số nguyên lớn hơn 0.')
      return
    }

    if (
      document.so_den !== null &&
      document.so_den !== undefined &&
      documents.some((item) => {
        if (item.id === document.id) return false
        const current = getDocumentWithDraft(item)
        return current.so_den === document.so_den
      })
    ) {
      if (typeof rowId === 'number') {
        setValidationErrors((current) => ({
          ...current,
          [rowId]: { so_den: 'Số đến đã tồn tại.' }
        }))
      }
      toast.error('Số đến đã tồn tại. Vui lòng nhập số khác.')
      return
    }

    const invalidDateFields = (
      ['ngay_den', 'ngay_van_ban', 'han_xu_ly', 'ngay_hoan_thanh'] as const
    ).filter((field) => !isValidDateInputValue(document[field]))

    if (invalidDateFields.length > 0) {
      if (typeof rowId === 'number') {
        setValidationErrors((current) => ({
          ...current,
          [rowId]: Object.fromEntries(
            invalidDateFields.map((field) => [field, 'Ngày không hợp lệ.'])
          )
        }))
      }
      toast.error('Các trường ngày phải có định dạng YYYY-MM-DD hợp lệ.')
      return
    }

    const parsed = incomingDocumentsSchema.safeParse(document)
    if (!parsed.success) {
      const fieldErrors: Partial<Record<EditableIncomingField, string>> = {}
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as EditableIncomingField | undefined
        if (key && !fieldErrors[key]) {
          fieldErrors[key] = issue.message
        }
      }
      if (typeof rowId === 'number') {
        setValidationErrors((current) => ({ ...current, [rowId]: fieldErrors }))
      }
      toast.error(parsed.error.issues[0]?.message ?? 'Dữ liệu văn bản không hợp lệ.')
      return
    }

    try {
      if (document.isNew) {
        const { id: _id, isNew: _isNew, created_at: _createdAt, ...data } = document
        void _id
        void _isNew
        void _createdAt
        await createMutation.mutateAsync(data)
        if (typeof rowId === 'number') manualDeadlineIdsRef.current.delete(rowId)
        setNewDocument(null)
        setActiveEditingId(null)
        toast.success('Tạo văn bản đến thành công!')
      } else if (document.id) {
        const documentId = document.id
        await updateMutation.mutateAsync({
          id: documentId,
          data: drafts[documentId] ?? {}
        })
        manualDeadlineIdsRef.current.delete(documentId)
        setDrafts((current) => {
          const next = { ...current }
          delete next[documentId]
          return next
        })
        setActiveEditingId(null)
        toast.success('Cập nhật văn bản đến thành công!')
      }
    } catch (error) {
      console.error('Lỗi lưu văn bản đến:', error)
      toast.error(getSaveErrorMessage(error, Boolean(document.isNew)))
    }
  }

  const handleCancel = useCallback(
    (id: number | undefined): void => {
      if (typeof id === 'number') {
        manualDeadlineIdsRef.current.delete(id)
      }
      if (id === newDocument?.id) {
        setNewDocument(null)
        setActiveEditingId(null)
        setValidationErrors((current) => {
          const next = { ...current }
          delete next[id ?? 0]
          return next
        })
      } else if (typeof id === 'number') {
        setDrafts((current) => {
          const next = { ...current }
          delete next[id]
          return next
        })
        setActiveEditingId((current) => (current === id ? null : current))
        setValidationErrors((current) => {
          const next = { ...current }
          delete next[id]
          return next
        })
      }
    },
    [newDocument?.id]
  )

  const handleDownloadWord = useCallback(
    async (row: EditableIncomingDocument): Promise<void> => {
      if (row.isNew) {
        toast.error('Vui lòng lưu văn bản trước khi tải Word.')
        return
      }
      try {
        const document = getDocumentWithDraft(row)
        await downloadDocx(
          'PHIẾU VĂN BẢN ĐẾN',
          'Thông tin tiếp nhận và xử lý',
          getIncomingDocxFields(document),
          `van-ban-den-${document.so_den ?? document.id}.docx`
        )
        toast.success('Đã tải xuống văn bản Word.')
      } catch (error) {
        console.error('Lỗi tạo văn bản Word:', error)
        toast.error('Không thể tạo văn bản Word để tải xuống.')
      }
    },
    [getDocumentWithDraft]
  )

  const handleRequestDelete = useCallback((row: EditableIncomingDocument): void => {
    if (row.isNew || typeof row.id !== 'number') return
    setDocumentToDelete(row)
  }, [])

  const handleConfirmDelete = async (): Promise<void> => {
    const id = documentToDelete?.id
    if (typeof id !== 'number') return

    try {
      const result = await deleteMutation.mutateAsync(id)
      if (!result.success) {
        toast.error('Không tìm thấy văn bản đến để xóa.')
        setDocumentToDelete(null)
        return
      }

      manualDeadlineIdsRef.current.delete(id)
      setDrafts((current) => {
        if (!(id in current)) return current
        const next = { ...current }
        delete next[id]
        return next
      })
      setValidationErrors((current) => {
        if (!(id in current)) return current
        const next = { ...current }
        delete next[id]
        return next
      })
      setActiveEditingId((current) => (current === id ? null : current))

      if ((incomingDocuments.data?.data.length ?? 0) <= 1 && pagination.page > 1) {
        setPagination((current) => ({ ...current, page: Math.max(1, current.page - 1) }))
      }

      setDocumentToDelete(null)
      toast.success('Xóa văn bản đến thành công!')
    } catch (error) {
      console.error('Lỗi xóa văn bản đến:', error)
      toast.error('Có lỗi xảy ra khi xóa văn bản đến.')
    }
  }

  const stats = useMemo(() => {
    let chuaXuLy = 0
    let dangXuLy = 0
    let quaHan = 0
    let sapToiHan = 0
    let daXong = 0

    documents.forEach((sourceRow) => {
      const row = getDocumentWithDraft(sourceRow)

      if (!hasIncomingAssignee(row)) {
        chuaXuLy++
        return
      }

      if (row.ngay_hoan_thanh) {
        daXong++
        return
      }

      const diffDays = getDaysDiffFromToday(row.han_xu_ly)
      if (diffDays === null) {
        dangXuLy++
        return
      }

      if (diffDays < 0) {
        quaHan++
      } else if (diffDays <= 3) {
        sapToiHan++
      } else {
        dangXuLy++
      }
    })

    return {
      total: incomingDocuments.data?.pagination.total ?? documents.length,
      chuaXuLy,
      dangXuLy,
      quaHan,
      sapToiHan,
      daXong
    }
  }, [documents, getDocumentWithDraft, incomingDocuments.data?.pagination.total])

  const activeEditingRow =
    activeEditingId === newDocument?.id
      ? newDocument
      : activeEditingId
        ? (documents.find((document) => document.id === activeEditingId) ?? null)
        : null
  const isSaving = createMutation.isPending || updateMutation.isPending

  return (
    <div
      className="flex w-full flex-col gap-4 pb-20"
      aria-live="polite"
      aria-busy={incomingDocuments.isFetching}
    >
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2">
          <FileText aria-hidden="true" className="size-6 text-blue-600" />
          <h1 className="text-xl font-bold tracking-wide text-blue-700 uppercase">CÔNG VĂN ĐẾN</h1>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => void incomingDocuments.refetch()}
            disabled={incomingDocuments.isFetching}
            aria-label="Làm mới danh sách văn bản đến"
            title="Làm mới danh sách"
          >
            <RefreshCw
              aria-hidden="true"
              className={cn(incomingDocuments.isFetching ? 'animate-spin' : '')}
            />
          </Button>
          <Button onClick={handleTaoCongVan}>
            <Plus data-icon="inline-start" aria-hidden="true" />
            Tạo công văn đến
          </Button>
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        Nhập trực tiếp thông tin văn bản đến (có thể để trống bất kỳ trường nào). Chọn danh mục có
        sẵn hoặc gõ tên mới — hệ thống sẽ tự động tạo danh mục trước khi lưu.
      </p>

      <div className="flex items-center gap-2">
        <Search aria-hidden="true" className="size-4 text-muted-foreground" />
        <label htmlFor="incoming-documents-search" className="sr-only">
          Tìm kiếm văn bản đến
        </label>
        <Input
          id="incoming-documents-search"
          name="incoming-documents-search"
          type="search"
          aria-label="Tìm kiếm văn bản đến"
          value={keyword}
          onChange={(event) => {
            setKeyword(event.target.value)
            setPagination((current) => ({ ...current, page: 1 }))
          }}
          placeholder="Tìm số đến, số ký hiệu, trích yếu, cơ quan gửi…"
          className="h-9 max-w-xl"
        />
      </div>

      <div className="flex flex-wrap items-center gap-3 text-xs">
        <span>
          Tổng: <strong className="text-blue-600">{stats.total}</strong> văn bản
        </span>
        <span>·</span>
        <span className="text-slate-600">
          Chưa giao: <strong className="text-slate-700">{stats.chuaXuLy}</strong>
        </span>
        <span>·</span>
        <span className="text-blue-600">
          Đang xử lý: <strong>{stats.dangXuLy}</strong>
        </span>
        <span>·</span>
        <span className="text-amber-600">
          Sắp tới hạn: <strong>{stats.sapToiHan}</strong>
        </span>
        <span>·</span>
        <span className="text-red-600">
          Quá hạn: <strong>{stats.quaHan}</strong>
        </span>
        <span>·</span>
        <span className="text-emerald-600">
          Đã xong: <strong>{stats.daXong}</strong>
        </span>
      </div>

      <CatalogRelationProvider>
        <IncomingDocumentsTable
          documents={documents}
          drafts={drafts}
          activeEditingId={activeEditingId}
          validationErrors={validationErrors}
          isPending={incomingDocuments.isPending}
          isError={incomingDocuments.isError}
          getDocumentWithDraft={getDocumentWithDraft}
          onChange={handleChange}
          onRelationChange={handleRelationChange}
          onCancel={handleCancel}
          onDownloadWord={(row) => void handleDownloadWord(row)}
          onDelete={handleRequestDelete}
        />
      </CatalogRelationProvider>

      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>
          Trang {incomingDocuments.data?.pagination.page ?? pagination.page} /{' '}
          {incomingDocuments.data?.pagination.totalPages ?? 1}
        </span>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={pagination.page <= 1 || incomingDocuments.isFetching}
            onClick={() => setPagination((current) => ({ ...current, page: current.page - 1 }))}
          >
            Trước
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={
              pagination.page >= (incomingDocuments.data?.pagination.totalPages ?? 1) ||
              incomingDocuments.isFetching
            }
            onClick={() => setPagination((current) => ({ ...current, page: current.page + 1 }))}
          >
            Sau
          </Button>
        </div>
      </div>

      {activeEditingRow ? (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 px-4 py-3 shadow-[0_-4px_12px_rgba(15,23,42,0.12)] backdrop-blur">
          <div className="mx-auto flex max-w-screen-2xl items-center justify-between gap-3">
            <div className="min-w-0 text-sm">
              <span className="font-medium text-foreground">Đang chỉnh sửa công văn đến</span>
              <span className="ml-2 text-muted-foreground">
                Số đến: {activeEditingRow.so_den ?? '(chưa đánh số)'}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Button
                variant="ghost"
                onClick={() => handleCancel(activeEditingRow.id)}
                disabled={isSaving}
              >
                <X data-icon="inline-start" aria-hidden="true" />
                Hủy
              </Button>
              <Button onClick={() => void handleSave(activeEditingRow)} disabled={isSaving}>
                <Save data-icon="inline-start" aria-hidden="true" />
                {isSaving ? 'Đang lưu…' : 'Lưu'}
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      <DeleteAlertModal
        isOpen={Boolean(documentToDelete)}
        onClose={() => setDocumentToDelete(null)}
        onConfirm={() => void handleConfirmDelete()}
        loading={deleteMutation.isPending}
        confirmDelaySeconds={5}
        title="Xóa công văn đến này?"
        description={
          <>
            Bạn có chắc chắn muốn xóa công văn đến{' '}
            <span className="font-semibold text-foreground">
              {formatIncomingDocumentDeleteSummary(documentToDelete)}
            </span>
            ? Hành động này không thể hoàn tác và dữ liệu sẽ bị xóa vĩnh viễn.
          </>
        }
      />
    </div>
  )
}
