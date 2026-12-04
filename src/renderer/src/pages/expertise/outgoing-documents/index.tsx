import { useCallback, useMemo, useState } from 'react'
import type { JSX } from 'react'
import { FileText, Plus, RefreshCw, Save, Search, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  useCreateOutgoingDocument,
  useOutgoingDocuments,
  useUpdateOutgoingDocument
} from '@/apis/outgoing-documents'
import { useDocumentTypes } from '@/apis/document-type'
import { useUrgencyLevels } from '@/apis/urgency-levels'
import { useConfidentialityLevels } from '@/apis/confidentiality-levels'
import { useDeliveryMethods } from '@/apis/delivery-methods'
import { useDepartments } from '@/apis/department'
import { usePeople } from '@/apis/people'
import { downloadDocx, type DocxField } from '@/lib/docx-export'
import { toOptions } from '@/lib/options'
import { OutgoingDocumentsData } from '@shared/type'
import {
  EditableField,
  EditableOutgoingDocument,
  OutgoingDocumentsTable,
  OutgoingDocumentOptions,
  ValidationErrors
} from './outgoing-documents-table'
import { getDocumentStatus } from './outgoing-documents-utils'
import { toDateInputValue } from '@/lib/date'

const getSaveErrorMessage = (error: unknown, isNew: boolean): string => {
  const message = error instanceof Error ? error.message : String(error)
  if (message.includes('UNIQUE constraint failed: outgoing_documents.so_ky_hieu')) {
    return 'Số, ký hiệu đã tồn tại. Vui lòng nhập giá trị khác.'
  }
  if (message.includes('UNIQUE constraint failed: outgoing_documents.so_di')) {
    return 'Số đi đã tồn tại. Vui lòng nhập số khác.'
  }
  if (message.includes('FOREIGN KEY constraint failed')) {
    return 'Một danh mục đã chọn không còn tồn tại. Vui lòng chọn lại dữ liệu.'
  }
  if (message.includes('NOT NULL constraint failed')) {
    return 'Vui lòng nhập đầy đủ các trường bắt buộc.'
  }
  return isNew ? 'Có lỗi xảy ra khi tạo văn bản đi.' : 'Có lỗi xảy ra khi cập nhật văn bản đi.'
}

const createEmptyDocument = (soDi: number): EditableOutgoingDocument => ({
  id: -Date.now(),
  isNew: true,
  so_di: soDi,
  so_ky_hieu: '',
  ngay_ban_hanh: new Date().toISOString().slice(0, 10),
  type_id: 0,
  trich_yeu: '',
  department_id: null,
  nguoi_ky_id: null,
  kinh_gui: '',
  noi_nhan: '',
  urgency_id: null,
  confidentiality_id: null,
  delivery_id: null,
  link_file: '',
  ngay_gui: null,
  so_ban: null,
  ghi_chu: ''
})

const getOutgoingDocxFields = (
  document: OutgoingDocumentsData,
  labels: Record<string, string>
): DocxField[] => [
  ['Số đi', document.so_di],
  ['Số, ký hiệu', document.so_ky_hieu],
  ['Ngày ban hành', document.ngay_ban_hanh],
  ['Loại văn bản', labels.type],
  ['Trích yếu nội dung', document.trich_yeu],
  ['Đơn vị soạn thảo', labels.department],
  ['Người ký', labels.signer],
  ['Kính gửi', document.kinh_gui],
  ['Nơi nhận', document.noi_nhan],
  ['Độ khẩn', labels.urgency],
  ['Độ mật', labels.confidentiality],
  ['Phương thức gửi', labels.delivery],
  ['Ngày gửi', document.ngay_gui],
  ['Số bản', document.so_ban],
  ['File đính kèm', document.link_file],
  ['Ghi chú', document.ghi_chu]
]

const getOptionLabel = (
  options: { label: string; value: number | string }[],
  value: number | null | undefined
): string => options.find((option) => option.value === value)?.label ?? ''

export function OutgoingDocuments(): JSX.Element {
  const [pagination, setPagination] = useState({ page: 1, limit: 25 })
  const [keyword, setKeyword] = useState('')
  const [newDocument, setNewDocument] = useState<EditableOutgoingDocument | null>(null)
  const [drafts, setDrafts] = useState<Record<number, Partial<OutgoingDocumentsData>>>({})
  const [activeEditingId, setActiveEditingId] = useState<number | null>(null)
  const [validationErrors, setValidationErrors] = useState<ValidationErrors>({})

  const documentTypesQuery = useDocumentTypes({ page: 1, limit: 1000 })
  const urgencyLevelsQuery = useUrgencyLevels({ page: 1, limit: 1000 })
  const confidentialityLevelsQuery = useConfidentialityLevels({ page: 1, limit: 1000 })
  const deliveryMethodsQuery = useDeliveryMethods({ page: 1, limit: 1000 })
  const departmentsQuery = useDepartments({ page: 1, limit: 1000 })
  const peopleQuery = usePeople({ page: 1, limit: 1000 })
  const outgoingDocuments = useOutgoingDocuments({
    page: pagination.page,
    limit: pagination.limit,
    keyword
  })
  const createMutation = useCreateOutgoingDocument()
  const updateMutation = useUpdateOutgoingDocument()

  const options: OutgoingDocumentOptions = useMemo(
    () => ({
      documentTypes: toOptions(documentTypesQuery.data?.data ?? [], (item) => item.ten_loai),
      urgencyLevels: toOptions(urgencyLevelsQuery.data?.data ?? [], (item) => item.do_khan),
      confidentialityLevels: toOptions(
        confidentialityLevelsQuery.data?.data ?? [],
        (item) => item.do_mat
      ),
      deliveryMethods: toOptions(deliveryMethodsQuery.data?.data ?? [], (item) => item.hinh_thuc),
      departments: toOptions(departmentsQuery.data?.data ?? [], (item) => item.ten_don_vi),
      people: toOptions(peopleQuery.data?.data ?? [], (item) => item.ho_ten)
    }),
    [
      documentTypesQuery.data?.data,
      urgencyLevelsQuery.data?.data,
      confidentialityLevelsQuery.data?.data,
      deliveryMethodsQuery.data?.data,
      departmentsQuery.data?.data,
      peopleQuery.data?.data
    ]
  )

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
          Number.isInteger(document.so_di) ? document.so_di : 0
        )
      ) + 1,
    [outgoingDocuments.data?.data]
  )
  const getDocumentWithDraft = useCallback(
    (document: EditableOutgoingDocument): EditableOutgoingDocument => ({
      ...document,
      ngay_ban_hanh: toDateInputValue(new Date(document.ngay_ban_hanh)),
      ngay_gui: document.ngay_gui ? toDateInputValue(new Date(document.ngay_gui)) : '',
      ...(document.id && !document.isNew ? drafts[document.id] : {})
    }),
    [drafts]
  )

  const setFieldError = (id: number, field: EditableField, message: string): void => {
    setValidationErrors((current) => ({ ...current, [id]: { ...current[id], [field]: message } }))
  }
  const handleChange = (
    id: number | undefined,
    field: EditableField,
    value: string | null | number
  ): void => {
    if (typeof id !== 'number') return
    setValidationErrors((current) => {
      if (!current[id]?.[field]) return current
      const next = { ...current, [id]: { ...current[id] } }
      delete next[id][field]
      return next
    })
    const numeric = [
      'so_di',
      'type_id',
      'department_id',
      'nguoi_ky_id',
      'urgency_id',
      'confidentiality_id',
      'delivery_id',
      'so_ban'
    ].includes(field)
    const parsedValue = numeric
      ? value === '' || Number.isNaN(Number(value))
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
  }

  const handleSave = async (sourceRow: EditableOutgoingDocument): Promise<void> => {
    const mergedDocument = getDocumentWithDraft(sourceRow)
    const document = {
      ...mergedDocument,
      so_ky_hieu: mergedDocument.so_ky_hieu.trim(),
      trich_yeu: mergedDocument.trich_yeu.trim()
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
        !Number.isInteger(document.so_di) || document.so_di <= 0,
        'Số đi phải là số nguyên lớn hơn 0.'
      )
    )
      return
    if (invalid('so_ky_hieu', !document.so_ky_hieu, 'Số, ký hiệu không được để trống.')) return
    if (invalid('so_ky_hieu', document.so_ky_hieu.length > 100, 'Số, ký hiệu tối đa 100 ký tự.'))
      return
    if (invalid('ngay_ban_hanh', !document.ngay_ban_hanh, 'Ngày ban hành không được để trống.'))
      return
    if (
      invalid(
        'type_id',
        !Number.isInteger(document.type_id) || document.type_id <= 0,
        'Vui lòng chọn loại văn bản.'
      )
    )
      return
    if (invalid('trich_yeu', !document.trich_yeu, 'Trích yếu không được để trống.')) return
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
    const duplicate = documents.find((item) => {
      if (item.id === document.id) return false
      const current = getDocumentWithDraft(item)
      return current.so_di === document.so_di || current.so_ky_hieu?.trim() === document.so_ky_hieu
    })
    if (duplicate) {
      const field =
        getDocumentWithDraft(duplicate).so_di === document.so_di ? 'so_di' : 'so_ky_hieu'
      const message =
        field === 'so_di' ? `Số đi ${document.so_di} đã tồn tại.` : 'Số, ký hiệu đã tồn tại.'
      if (typeof id === 'number') setFieldError(id, field, 'Giá trị đã tồn tại.')
      toast.error(message)
      return
    }
    try {
      if (document.isNew) {
        const { id: _, isNew: __, created_at: ___, ...data } = document
        void _
        void __
        void ___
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

  const handleCancel = (id: number | undefined): void => {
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
    setActiveEditingId(null)
  }
  const handleDownloadWord = async (row: EditableOutgoingDocument): Promise<void> => {
    if (row.isNew) {
      toast.error('Vui lòng lưu văn bản trước khi tải Word.')
      return
    }
    try {
      const document = getDocumentWithDraft(row)
      await downloadDocx(
        'PHIẾU VĂN BẢN ĐI',
        'Thông tin phát hành',
        getOutgoingDocxFields(document, {
          type: getOptionLabel(options.documentTypes, document.type_id),
          department: getOptionLabel(options.departments, document.department_id),
          signer: getOptionLabel(options.people, document.nguoi_ky_id),
          urgency: getOptionLabel(options.urgencyLevels, document.urgency_id),
          confidentiality: getOptionLabel(
            options.confidentialityLevels,
            document.confidentiality_id
          ),
          delivery: getOptionLabel(options.deliveryMethods, document.delivery_id)
        }),
        `van-ban-di-${row.so_di}.docx`
      )
      toast.success('Đã tải xuống văn bản Word.')
    } catch (error) {
      console.error('Lỗi tạo văn bản Word:', error)
      toast.error('Không thể tạo văn bản Word để tải xuống.')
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
    <div className="w-full space-y-4 pb-20">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-center gap-2">
          <FileText aria-hidden="true" className="h-6 w-6 text-blue-600" />
          <h1 className="text-xl font-bold uppercase tracking-wide text-blue-700">CÔNG VĂN ĐI</h1>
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
              className={outgoingDocuments.isFetching ? 'h-4 w-4 animate-spin' : 'h-4 w-4'}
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
            className="gap-2"
          >
            <Plus aria-hidden="true" className="h-4 w-4" />
            Tạo công văn đi
          </Button>
        </div>
      </div>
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
        <Search aria-hidden="true" className="h-4 w-4 text-muted-foreground" />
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
      <OutgoingDocumentsTable
        documents={documents}
        drafts={drafts}
        options={options}
        validationErrors={validationErrors}
        isSaving={isSaving}
        isLoading={outgoingDocuments.isLoading || outgoingDocuments.isFetching}
        isError={outgoingDocuments.isError}
        getDocumentWithDraft={getDocumentWithDraft}
        onChange={handleChange}
        onCancel={handleCancel}
        onDownloadWord={(row) => void handleDownloadWord(row)}
      />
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
      {activeEditingRow && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-white/95 px-4 py-3 shadow-[0_-4px_12px_rgba(15,23,42,0.12)] backdrop-blur">
          <div className="mx-auto flex max-w-screen-2xl items-center justify-between gap-3">
            <div className="min-w-0 text-sm">
              <span className="font-medium text-slate-700">Đang chỉnh sửa công văn đi</span>
              <span className="ml-2 text-muted-foreground">Số đi: {activeEditingRow.so_di}</span>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Button
                variant="ghost"
                onClick={() => handleCancel(activeEditingRow.id)}
                disabled={isSaving}
              >
                <X aria-hidden="true" className="h-4 w-4" />
                Hủy
              </Button>
              <Button
                onClick={() => void handleSave(activeEditingRow)}
                disabled={isSaving}
                className="gap-2"
              >
                <Save aria-hidden="true" className="h-4 w-4" />
                {isSaving ? 'Đang lưu…' : 'Lưu'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
