import { useCallback, useMemo, useState } from 'react'
import type { JSX } from 'react'
import { FileText, Plus, RefreshCw, Save, Search, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { DeleteAlertModal } from '@/components/ui/delete-alert-modal'
import { Input } from '@/components/ui/input'
import { CatalogRelationProvider } from '@/components/catalog-relation-combobox'
import { type RelationComboboxValue } from '@/components/ui/relation-combobox'
import {
  useCreateOutgoingDocument,
  useDeleteOutgoingDocument,
  useOutgoingDocuments,
  useUpdateOutgoingDocument
} from '@/apis/outgoing-documents'
import { outgoingDocumentsSchema } from '@/schemas/outgoing-documents'
import { downloadDocx, type DocxField } from '@/lib/docx-export'
import {
  formatDate,
  getTodayDateInputValue,
  isValidDateInputValue,
  toDateInputValue
} from '@/lib/date'
import { cn } from '@/lib/utils'
import { OutgoingDocumentsData } from '@shared/type'
import {
  EditableField,
  EditableOutgoingDocument,
  OutgoingDocumentsTable,
  ValidationErrors
} from './outgoing-documents-table'
import {
  formatOutgoingDocumentDeleteSummary,
  getDocumentStatus,
  OUTGOING_RELATION_FIELDS,
  type OutgoingRelationKey
} from './outgoing-documents-utils'

const getSaveErrorMessage = (error: unknown, isNew: boolean): string => {
  const message = error instanceof Error ? error.message : String(error)
  if (
    message.includes('outgoing_documents_so_ky_hieu_key') ||
    message.includes('UNIQUE constraint failed: outgoing_documents.so_ky_hieu')
  ) {
    return 'Số, ký hiệu đã tồn tại. Vui lòng nhập giá trị khác.'
  }
  if (message.includes('value too long')) {
    return 'Một trường danh mục hoặc văn bản vượt quá độ dài tối đa cho phép.'
  }
  if (message.includes('duplicate key value') || message.includes('UNIQUE constraint failed')) {
    return 'Dữ liệu bị trùng với bản ghi đã có. Vui lòng kiểm tra lại.'
  }
  return isNew ? 'Có lỗi xảy ra khi tạo văn bản đi.' : 'Có lỗi xảy ra khi cập nhật văn bản đi.'
}

const createEmptyDocument = (soDi: number): EditableOutgoingDocument => ({
  id: -Date.now(),
  isNew: true,
  so_di: soDi,
  so_ky_hieu: null,
  ngay_ban_hanh: getTodayDateInputValue(),
  type_id: null,
  type_name: null,
  trich_yeu: null,
  department_id: null,
  department_name: null,
  nguoi_ky_id: null,
  signer_name: null,
  kinh_gui: null,
  noi_nhan: null,
  urgency_id: null,
  urgency_name: null,
  confidentiality_id: null,
  confidentiality_name: null,
  delivery_id: null,
  delivery_name: null,
  link_file: null,
  ngay_gui: null,
  so_ban: null,
  ghi_chu: null
})

const getOutgoingDocxFields = (document: OutgoingDocumentsData): DocxField[] => [
  ['Số đi', document.so_di ?? ''],
  ['Số, ký hiệu', document.so_ky_hieu ?? ''],
  ['Ngày ban hành', formatDate(document.ngay_ban_hanh)],
  ['Loại văn bản', document.type_name ?? ''],
  ['Trích yếu nội dung', document.trich_yeu ?? ''],
  ['Đơn vị soạn thảo', document.department_name ?? ''],
  ['Người ký', document.signer_name ?? ''],
  ['Kính gửi', document.kinh_gui ?? ''],
  ['Nơi nhận', document.noi_nhan ?? ''],
  ['Độ khẩn', document.urgency_name ?? ''],
  ['Độ mật', document.confidentiality_name ?? ''],
  ['Phương thức gửi', document.delivery_name ?? ''],
  ['Ngày gửi', formatDate(document.ngay_gui)],
  ['Số bản', document.so_ban ?? ''],
  ['File đính kèm', document.link_file ?? ''],
  ['Ghi chú', document.ghi_chu ?? '']
]

const numericFields = new Set<EditableField>(['so_di', 'so_ban'])

export function OutgoingDocuments(): JSX.Element {
  const [pagination, setPagination] = useState({ page: 1, limit: 25 })
  const [keyword, setKeyword] = useState('')
  const [newDocument, setNewDocument] = useState<EditableOutgoingDocument | null>(null)
  const [drafts, setDrafts] = useState<Record<number, Partial<OutgoingDocumentsData>>>({})
  const [activeEditingId, setActiveEditingId] = useState<number | null>(null)
  const [validationErrors, setValidationErrors] = useState<ValidationErrors>({})
  const [documentToDelete, setDocumentToDelete] = useState<EditableOutgoingDocument | null>(null)

  const outgoingDocuments = useOutgoingDocuments({
    page: pagination.page,
    limit: pagination.limit,
    keyword
  })
  const createMutation = useCreateOutgoingDocument()
  const updateMutation = useUpdateOutgoingDocument()
  const deleteMutation = useDeleteOutgoingDocument()

  const documents = useMemo(
    () =>
      newDocument
        ? [newDocument, ...(outgoingDocuments.data?.data ?? [])]
        : (outgoingDocuments.data?.data ?? []),
    [newDocument, outgoingDocuments.data?.data]
  )

  const nextSoDi = useMemo(
    () =>
      Math.max(
        0,
        ...(outgoingDocuments.data?.data ?? []).map((document) =>
          typeof document.so_di === 'number' && Number.isInteger(document.so_di)
            ? document.so_di
            : 0
        )
      ) + 1,
    [outgoingDocuments.data?.data]
  )

  const getDocumentWithDraft = useCallback(
    (document: EditableOutgoingDocument): EditableOutgoingDocument => {
      const merged = {
        ...document,
        ...(document.id && !document.isNew ? drafts[document.id] : {})
      }
      return {
        ...merged,
        ngay_ban_hanh: merged.ngay_ban_hanh ? toDateInputValue(merged.ngay_ban_hanh) : null,
        ngay_gui: merged.ngay_gui ? toDateInputValue(merged.ngay_gui) : null
      }
    },
    [drafts]
  )

  const setFieldError = (id: number, field: EditableField, message: string): void => {
    setValidationErrors((current) => ({ ...current, [id]: { ...current[id], [field]: message } }))
  }

  const handleChange = useCallback(
    (id: number | undefined, field: EditableField, value: string | null | number): void => {
      if (typeof id !== 'number') return
      setValidationErrors((current) => {
        if (!current[id]?.[field]) return current
        const next = { ...current, [id]: { ...current[id] } }
        delete next[id][field]
        return next
      })
      const parsedValue = numericFields.has(field)
        ? value === '' || value === null || Number.isNaN(Number(value))
          ? null
          : Number(value)
        : value
      if (id === newDocument?.id) {
        setActiveEditingId(id)
        setNewDocument((current) => (current ? { ...current, [field]: parsedValue } : current))
      } else {
        setActiveEditingId(id)
        setDrafts((current) => ({ ...current, [id]: { ...current[id], [field]: parsedValue } }))
      }
    },
    [newDocument?.id]
  )

  const handleRelationChange = useCallback(
    (id: number | undefined, relation: OutgoingRelationKey, value: RelationComboboxValue): void => {
      if (typeof id !== 'number') return
      const { idField, nameField } = OUTGOING_RELATION_FIELDS[relation]

      setValidationErrors((current) => {
        if (!current[id]?.[idField] && !current[id]?.[nameField]) return current
        const next = { ...current, [id]: { ...current[id] } }
        delete next[id][idField]
        delete next[id][nameField]
        return next
      })

      const patch: Partial<OutgoingDocumentsData> = {
        [idField]: value.id,
        [nameField]: value.label
      }

      if (id === newDocument?.id) {
        setActiveEditingId(id)
        setNewDocument((current) => (current ? { ...current, ...patch } : current))
      } else {
        setActiveEditingId(id)
        setDrafts((current) => ({ ...current, [id]: { ...current[id], ...patch } }))
      }
    },
    [newDocument?.id]
  )

  const handleSave = async (sourceRow: EditableOutgoingDocument): Promise<void> => {
    const mergedDocument = getDocumentWithDraft(sourceRow)
    const trimmedSoKyHieu = mergedDocument.so_ky_hieu?.trim() || null
    const document: EditableOutgoingDocument = {
      ...mergedDocument,
      so_ky_hieu: trimmedSoKyHieu,
      trich_yeu: mergedDocument.trich_yeu?.trim() || null
    }
    const id = document.id

    setValidationErrors((current) => {
      const next = { ...current }
      if (typeof id === 'number') delete next[id]
      return next
    })

    const invalid = (field: EditableField, condition: boolean, message: string): boolean => {
      if (!condition) return false
      if (typeof id === 'number') setFieldError(id, field, message)
      toast.error(message)
      return true
    }

    if (
      invalid(
        'so_di',
        document.so_di !== null &&
          document.so_di !== undefined &&
          (!Number.isInteger(document.so_di) || document.so_di <= 0),
        'Số đi phải là số nguyên lớn hơn 0.'
      )
    )
      return

    if (
      invalid(
        'ngay_ban_hanh',
        !isValidDateInputValue(document.ngay_ban_hanh),
        'Ngày ban hành phải đúng định dạng YYYY-MM-DD.'
      )
    )
      return

    if (
      invalid(
        'ngay_gui',
        !isValidDateInputValue(document.ngay_gui),
        'Ngày gửi phải đúng định dạng YYYY-MM-DD.'
      )
    )
      return

    if (
      invalid(
        'so_ban',
        document.so_ban !== null &&
          document.so_ban !== undefined &&
          (!Number.isInteger(document.so_ban) || document.so_ban <= 0),
        'Số bản phải là số nguyên lớn hơn 0.'
      )
    )
      return

    if (trimmedSoKyHieu) {
      const duplicate = documents.find((item) => {
        if (item.id === document.id) return false
        const current = getDocumentWithDraft(item)
        return current.so_ky_hieu?.trim() === trimmedSoKyHieu
      })
      if (duplicate) {
        if (typeof id === 'number') setFieldError(id, 'so_ky_hieu', 'Giá trị đã tồn tại.')
        toast.error('Số, ký hiệu đã tồn tại.')
        return
      }
    }

    const parsed = outgoingDocumentsSchema.safeParse(document)
    if (!parsed.success) {
      const fieldErrors: Partial<Record<EditableField, string>> = {}
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as EditableField | undefined
        if (key && !fieldErrors[key]) {
          fieldErrors[key] = issue.message
        }
      }
      if (typeof id === 'number') {
        setValidationErrors((current) => ({ ...current, [id]: fieldErrors }))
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
        setNewDocument(null)
      } else if (document.id) {
        const documentId = document.id
        await updateMutation.mutateAsync({ id: documentId, data: drafts[documentId] ?? {} })
        setDrafts((current) => {
          const next = { ...current }
          delete next[documentId]
          return next
        })
      }
      setActiveEditingId(null)
      toast.success(
        document.isNew ? 'Tạo văn bản đi thành công!' : 'Cập nhật văn bản đi thành công!'
      )
    } catch (error) {
      console.error('Lỗi lưu văn bản đi:', error)
      toast.error(getSaveErrorMessage(error, Boolean(document.isNew)))
    }
  }

  const handleCancel = useCallback(
    (id: number | undefined): void => {
      if (id === newDocument?.id) setNewDocument(null)
      if (typeof id === 'number') {
        setDrafts((current) => {
          const next = { ...current }
          delete next[id]
          return next
        })
        setValidationErrors((current) => {
          const next = { ...current }
          delete next[id]
          return next
        })
      }
      setActiveEditingId((current) => (current === id ? null : current))
    },
    [newDocument?.id]
  )

  const handleDownloadWord = useCallback(
    async (row: EditableOutgoingDocument): Promise<void> => {
      if (row.isNew) {
        toast.error('Vui lòng lưu văn bản trước khi tải Word.')
        return
      }
      try {
        const document = getDocumentWithDraft(row)
        await downloadDocx(
          'PHIẾU VĂN BẢN ĐI',
          'Thông tin phát hành',
          getOutgoingDocxFields(document),
          `van-ban-di-${document.so_di ?? document.id}.docx`
        )
        toast.success('Đã tải xuống văn bản Word.')
      } catch (error) {
        console.error('Lỗi tạo văn bản Word:', error)
        toast.error('Không thể tạo văn bản Word để tải xuống.')
      }
    },
    [getDocumentWithDraft]
  )

  const handleRequestDelete = useCallback((row: EditableOutgoingDocument): void => {
    if (row.isNew || typeof row.id !== 'number') return
    setDocumentToDelete(row)
  }, [])

  const handleConfirmDelete = async (): Promise<void> => {
    const id = documentToDelete?.id
    if (typeof id !== 'number') return

    try {
      const result = await deleteMutation.mutateAsync(id)
      if (!result.success) {
        toast.error('Không tìm thấy văn bản đi để xóa.')
        setDocumentToDelete(null)
        return
      }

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

      if ((outgoingDocuments.data?.data.length ?? 0) <= 1 && pagination.page > 1) {
        setPagination((current) => ({ ...current, page: Math.max(1, current.page - 1) }))
      }

      setDocumentToDelete(null)
      toast.success('Xóa văn bản đi thành công!')
    } catch (error) {
      console.error('Lỗi xóa văn bản đi:', error)
      toast.error('Có lỗi xảy ra khi xóa văn bản đi.')
    }
  }

  const stats = useMemo(() => {
    const result = {
      total: outgoingDocuments.data?.pagination.total ?? documents.length,
      chuaCapSo: 0,
      chuaGui: 0,
      daGui: 0
    }
    documents.forEach((row) => {
      const status = getDocumentStatus(getDocumentWithDraft(row))
      if (status.label === 'Chưa cấp số') result.chuaCapSo++
      else if (status.label === 'Chưa gửi') result.chuaGui++
      else result.daGui++
    })
    return result
  }, [documents, getDocumentWithDraft, outgoingDocuments.data?.pagination.total])

  const activeEditingRow = activeEditingId
    ? (documents.find((row) => row.id === activeEditingId) ?? null)
    : null
  const isSaving = createMutation.isPending || updateMutation.isPending

  return (
    <div className="flex w-full flex-col gap-4 pb-20">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-center gap-2">
          <FileText aria-hidden="true" className="size-6 text-blue-600" />
          <h1 className="text-xl font-bold tracking-wide text-blue-700 uppercase">CÔNG VĂN ĐI</h1>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => void outgoingDocuments.refetch()}
            disabled={outgoingDocuments.isFetching}
            aria-label="Làm mới danh sách văn bản đi"
            title="Làm mới danh sách"
          >
            <RefreshCw
              aria-hidden="true"
              className={cn(outgoingDocuments.isFetching ? 'animate-spin' : '')}
            />
          </Button>
          <Button
            onClick={() => {
              if (newDocument) {
                toast.error('Vui lòng lưu hoặc hủy văn bản đang tạo trước.')
                return
              }
              const document = createEmptyDocument(nextSoDi)
              setNewDocument(document)
              setActiveEditingId(document.id ?? null)
            }}
          >
            <Plus data-icon="inline-start" aria-hidden="true" />
            Tạo công văn đi
          </Button>
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        Nhập trực tiếp thông tin văn bản đi (có thể để trống bất kỳ trường nào). Chọn danh mục có
        sẵn hoặc gõ tên mới — hệ thống sẽ tự động tạo danh mục trước khi lưu.
      </p>

      <div className="flex flex-wrap items-center gap-3 text-xs" aria-live="polite">
        <span>
          Tổng: <strong className="text-blue-600">{stats.total}</strong> văn bản
        </span>
        <span className="text-slate-600">
          Chưa cấp số: <strong>{stats.chuaCapSo}</strong>
        </span>
        <span className="text-amber-600">
          Chưa gửi: <strong>{stats.chuaGui}</strong>
        </span>
        <span className="text-emerald-600">
          Đã gửi: <strong>{stats.daGui}</strong>
        </span>
      </div>

      <div className="flex items-center gap-2">
        <Search aria-hidden="true" className="size-4 text-muted-foreground" />
        <Input
          aria-label="Tìm kiếm công văn đi"
          name="outgoing-documents-search"
          type="search"
          autoComplete="off"
          value={keyword}
          onChange={(event) => {
            setKeyword(event.target.value)
            setPagination((current) => ({ ...current, page: 1 }))
          }}
          placeholder="Tìm số đi, số ký hiệu, trích yếu, nơi nhận…"
          className="h-9 max-w-xl"
        />
      </div>

      <CatalogRelationProvider>
        <OutgoingDocumentsTable
          documents={documents}
          drafts={drafts}
          activeEditingId={activeEditingId}
          validationErrors={validationErrors}
          isLoading={outgoingDocuments.isLoading || outgoingDocuments.isFetching}
          isError={outgoingDocuments.isError}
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
          Trang {outgoingDocuments.data?.pagination.page ?? pagination.page} /{' '}
          {outgoingDocuments.data?.pagination.totalPages ?? 1}
        </span>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={pagination.page <= 1 || outgoingDocuments.isFetching}
            onClick={() => setPagination((current) => ({ ...current, page: current.page - 1 }))}
          >
            Trước
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={
              pagination.page >= (outgoingDocuments.data?.pagination.totalPages ?? 1) ||
              outgoingDocuments.isFetching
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
              <span className="font-medium text-foreground">Đang chỉnh sửa công văn đi</span>
              <span className="ml-2 text-muted-foreground">
                Số đi: {activeEditingRow.so_di ?? '(chưa đánh số)'}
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
        title="Xóa công văn đi này?"
        description={
          <>
            Bạn có chắc chắn muốn xóa công văn đi{' '}
            <span className="font-semibold text-foreground">
              {formatOutgoingDocumentDeleteSummary(documentToDelete)}
            </span>
            ? Hành động này không thể hoàn tác và dữ liệu sẽ bị xóa vĩnh viễn.
          </>
        }
      />
    </div>
  )
}
