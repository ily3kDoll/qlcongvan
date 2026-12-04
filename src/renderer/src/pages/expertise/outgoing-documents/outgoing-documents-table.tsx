import { memo } from 'react'
import type { JSX } from 'react'
import { Download, X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table'
import {
  ConfidentialityQuickFillInput,
  DeliveryMethodQuickFillInput,
  DepartmentQuickFillInput,
  DocumentTypeQuickFillInput,
  PeopleQuickFillInput,
  UrgencyQuickFillInput
} from '@/components/catalog-quick-fill-input'
import { cn } from '@/lib/utils'
import { OutgoingDocumentsData } from '@shared/type'
import { getDocumentStatus } from './outgoing-documents-utils'

export type EditableOutgoingDocument = OutgoingDocumentsData & { isNew?: boolean }
export type EditableField = keyof Omit<OutgoingDocumentsData, 'id' | 'created_at'>
export type ValidationErrors = Record<number, Partial<Record<EditableField, string>>>

type OutgoingDocumentsTableProps = {
  documents: EditableOutgoingDocument[]
  drafts: Record<number, Partial<OutgoingDocumentsData>>
  activeEditingId: number | null
  validationErrors: ValidationErrors
  isLoading: boolean
  isError: boolean
  getDocumentWithDraft: (document: EditableOutgoingDocument) => EditableOutgoingDocument
  onChange: (id: number | undefined, field: EditableField, value: string | null | number) => void
  onCancel: (id: number | undefined) => void
  onDownloadWord: (document: EditableOutgoingDocument) => void
}

const numericFields = new Set<EditableField>(['so_di', 'so_ban'])

function parseValue(field: EditableField, value: string): string | null | number {
  if (!numericFields.has(field)) return value
  if (value === '') return null
  const parsedValue = Number(value)
  return Number.isNaN(parsedValue) ? null : parsedValue
}

interface DocumentTableRowProps {
  row: EditableOutgoingDocument
  hasDraft: boolean
  isActiveEditing: boolean
  rowErrors?: Partial<Record<EditableField, string>>
  onChange: (id: number | undefined, field: EditableField, value: string | null | number) => void
  onCancel: (id: number | undefined) => void
  onDownloadWord: (document: EditableOutgoingDocument) => void
}

const DocumentTableRow = memo(function DocumentTableRow({
  row,
  hasDraft,
  isActiveEditing,
  rowErrors,
  onChange,
  onCancel,
  onDownloadWord
}: DocumentTableRowProps): JSX.Element {
  const status = getDocumentStatus(row)
  const pending = Boolean(row.isNew || hasDraft)
  const fieldErrorClass = (field: EditableField): string =>
    rowErrors?.[field] ? 'border-destructive ring-1 ring-destructive/20' : ''

  const renderInput = (
    field: EditableField,
    label: string,
    value: string | number | null | undefined,
    type: 'text' | 'number' = 'text'
  ): JSX.Element => (
    <Input
      aria-label={label}
      type={type}
      value={value ?? ''}
      onChange={(event) => onChange(row.id, field, parseValue(field, event.target.value))}
      className={fieldErrorClass(field)}
    />
  )

  return (
    <TableRow
      className={cn(
        isActiveEditing
          ? 'bg-blue-50/70 hover:bg-blue-50'
          : row.isNew
            ? 'bg-amber-50/40 hover:bg-amber-50/60'
            : 'hover:bg-slate-50/50'
      )}
    >
      <TableCell>{renderInput('so_di', 'Số đi', row.so_di, 'number')}</TableCell>
      <TableCell>
        <Input
          aria-label="Số, ký hiệu"
          value={row.so_ky_hieu ?? ''}
          maxLength={100}
          onChange={(event) => onChange(row.id, 'so_ky_hieu', event.target.value)}
          placeholder="Ví dụ: 12/CV-UBND…"
          className={fieldErrorClass('so_ky_hieu')}
        />
      </TableCell>
      <TableCell className="border-r">
        <Badge
          variant="outline"
          className={cn('gap-1.5 px-2.5 py-1 whitespace-nowrap', status.className)}
        >
          {status.label}
        </Badge>
      </TableCell>
      <TableCell>
        <Input
          aria-label="Ngày ban hành"
          type="date"
          value={row.ngay_ban_hanh ?? ''}
          onChange={(event) => onChange(row.id, 'ngay_ban_hanh', event.target.value || null)}
          className={cn('w-34', fieldErrorClass('ngay_ban_hanh'))}
        />
      </TableCell>
      <TableCell>
        <DocumentTypeQuickFillInput
          id={`outgoing-${row.id}-loai-van-ban`}
          aria-label="Loại văn bản"
          value={row.loai_van_ban ?? ''}
          onValueChange={(value) => onChange(row.id, 'loai_van_ban', value)}
          placeholder="Loại văn bản…"
          invalid={Boolean(rowErrors?.loai_van_ban)}
        />
      </TableCell>
      <TableCell>
        <Input
          aria-label="Trích yếu nội dung"
          value={row.trich_yeu ?? ''}
          onChange={(event) => onChange(row.id, 'trich_yeu', event.target.value)}
          placeholder="Nhập trích yếu…"
          className={fieldErrorClass('trich_yeu')}
        />
      </TableCell>
      <TableCell>
        <DepartmentQuickFillInput
          id={`outgoing-${row.id}-don-vi-chu-tri`}
          aria-label="Đơn vị soạn thảo"
          value={row.don_vi_chu_tri ?? ''}
          onValueChange={(value) => onChange(row.id, 'don_vi_chu_tri', value)}
          placeholder="Đơn vị soạn thảo…"
          invalid={Boolean(rowErrors?.don_vi_chu_tri)}
        />
      </TableCell>
      <TableCell>
        <PeopleQuickFillInput
          id={`outgoing-${row.id}-nguoi-ky`}
          aria-label="Người ký"
          value={row.nguoi_ky ?? ''}
          onValueChange={(value) => onChange(row.id, 'nguoi_ky', value)}
          placeholder="Người ký…"
          invalid={Boolean(rowErrors?.nguoi_ky)}
        />
      </TableCell>
      <TableCell>{renderInput('kinh_gui', 'Kính gửi', row.kinh_gui)}</TableCell>
      <TableCell>{renderInput('noi_nhan', 'Nơi nhận', row.noi_nhan)}</TableCell>
      <TableCell>
        <UrgencyQuickFillInput
          id={`outgoing-${row.id}-do-khan`}
          aria-label="Độ khẩn"
          value={row.do_khan ?? ''}
          onValueChange={(value) => onChange(row.id, 'do_khan', value)}
          placeholder="Độ khẩn…"
          invalid={Boolean(rowErrors?.do_khan)}
        />
      </TableCell>
      <TableCell>
        <ConfidentialityQuickFillInput
          id={`outgoing-${row.id}-do-mat`}
          aria-label="Độ mật"
          value={row.do_mat ?? ''}
          onValueChange={(value) => onChange(row.id, 'do_mat', value)}
          placeholder="Độ mật…"
          invalid={Boolean(rowErrors?.do_mat)}
        />
      </TableCell>
      <TableCell>
        <DeliveryMethodQuickFillInput
          id={`outgoing-${row.id}-hinh-thuc-gui`}
          aria-label="Phương thức gửi"
          value={row.hinh_thuc_gui ?? ''}
          onValueChange={(value) => onChange(row.id, 'hinh_thuc_gui', value)}
          placeholder="Phương thức gửi…"
          invalid={Boolean(rowErrors?.hinh_thuc_gui)}
        />
      </TableCell>
      <TableCell>
        <Input
          aria-label="Ngày gửi"
          type="date"
          value={row.ngay_gui ?? ''}
          onChange={(event) => onChange(row.id, 'ngay_gui', event.target.value || null)}
          className={cn('w-34', fieldErrorClass('ngay_gui'))}
        />
      </TableCell>
      <TableCell>{renderInput('so_ban', 'Số bản', row.so_ban, 'number')}</TableCell>
      <TableCell>{renderInput('link_file', 'File đính kèm', row.link_file)}</TableCell>
      <TableCell>{renderInput('ghi_chu', 'Ghi chú', row.ghi_chu)}</TableCell>
      <TableCell className="text-center">
        <div className="flex flex-wrap items-center justify-center gap-1">
          {!row.isNew ? (
            <Button size="sm" variant="outline" onClick={() => onDownloadWord(row)}>
              <Download data-icon="inline-start" aria-hidden="true" />
              Tải xuống
            </Button>
          ) : null}
          {pending ? (
            <Button
              size="sm"
              variant="ghost"
              aria-label={`Hủy thay đổi văn bản số ${row.so_di ?? ''}`}
              onClick={() => onCancel(row.id)}
            >
              <X aria-hidden="true" />
            </Button>
          ) : null}
        </div>
      </TableCell>
    </TableRow>
  )
})

const TABLE_HEADINGS = [
  'Số đi',
  'Số, ký hiệu',
  'Tình trạng',
  'Ngày ban hành',
  'Loại văn bản',
  'Trích yếu',
  'Đơn vị soạn thảo',
  'Người ký',
  'Kính gửi',
  'Nơi nhận',
  'Độ khẩn',
  'Độ mật',
  'Phương thức gửi',
  'Ngày gửi',
  'Số bản',
  'File đính kèm',
  'Ghi chú',
  'Thao tác'
]

export function OutgoingDocumentsTable({
  documents,
  drafts,
  activeEditingId,
  validationErrors,
  isLoading,
  isError,
  getDocumentWithDraft,
  onChange,
  onCancel,
  onDownloadWord
}: OutgoingDocumentsTableProps): JSX.Element {
  return (
    <div className="overflow-x-auto rounded-lg border" aria-busy={isLoading}>
      <Table className="min-w-[2000px]">
        <caption className="sr-only">Danh sách công văn đi</caption>
        <TableHeader>
          <TableRow className="bg-slate-50 hover:bg-slate-50">
            <TableHead colSpan={2} className="border-r bg-blue-50 text-center font-semibold">
              VĂN BẢN ĐI
            </TableHead>
            <TableHead className="border-r bg-emerald-50 text-center font-semibold">
              TÌNH TRẠNG
            </TableHead>
            <TableHead colSpan={7} className="border-r bg-violet-50 text-center font-semibold">
              NỘI DUNG VĂN BẢN
            </TableHead>
            <TableHead
              colSpan={8}
              className="bg-[#FBC49F] text-center font-semibold text-[#B95E19]"
            >
              PHÁT HÀNH
            </TableHead>
          </TableRow>
          <TableRow className="bg-slate-50/80">
            {TABLE_HEADINGS.map((heading) => (
              <TableHead key={heading} className="min-w-36 font-medium">
                {heading}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading && documents.length === 0 ? (
            <TableRow>
              <TableCell colSpan={18} className="h-32 text-center text-muted-foreground">
                Đang tải danh sách…
              </TableCell>
            </TableRow>
          ) : isError && documents.length === 0 ? (
            <TableRow>
              <TableCell colSpan={18} className="h-32 text-center text-destructive">
                Không thể tải danh sách công văn. Vui lòng thử lại.
              </TableCell>
            </TableRow>
          ) : documents.length === 0 ? (
            <TableRow>
              <TableCell colSpan={18} className="h-32 text-center text-muted-foreground">
                Chưa có công văn phù hợp với bộ lọc.
              </TableCell>
            </TableRow>
          ) : (
            documents.map((sourceRow) => {
              const row = getDocumentWithDraft(sourceRow)
              const rowId = row.id
              return (
                <DocumentTableRow
                  key={rowId}
                  row={row}
                  hasDraft={Boolean(rowId && drafts[rowId])}
                  isActiveEditing={rowId === activeEditingId}
                  rowErrors={rowId !== undefined ? validationErrors[rowId] : undefined}
                  onChange={onChange}
                  onCancel={onCancel}
                  onDownloadWord={onDownloadWord}
                />
              )
            })
          )}
        </TableBody>
      </Table>
    </div>
  )
}
