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
import { SearchableInputGroup, SearchableInputOption } from '@/components/ui/searchable-input-group'
import { cn } from 'cn'
import { OutgoingDocumentsData } from 'src/shared/type'
import { getDocumentStatus } from './outgoing-documents-utils'

export type EditableOutgoingDocument = OutgoingDocumentsData & { isNew?: boolean }
export type EditableField = keyof Omit<OutgoingDocumentsData, 'id' | 'created_at'>
export type ValidationErrors = Record<number, Partial<Record<EditableField, string>>>

export type OutgoingDocumentOptions = {
  documentTypes: SearchableInputOption[]
  urgencyLevels: SearchableInputOption[]
  confidentialityLevels: SearchableInputOption[]
  deliveryMethods: SearchableInputOption[]
  departments: SearchableInputOption[]
  people: SearchableInputOption[]
}

type OutgoingDocumentsTableProps = {
  documents: EditableOutgoingDocument[]
  drafts: Record<number, Partial<OutgoingDocumentsData>>
  options: OutgoingDocumentOptions
  validationErrors: ValidationErrors
  isSaving: boolean
  isLoading: boolean
  isError: boolean
  getDocumentWithDraft: (document: EditableOutgoingDocument) => EditableOutgoingDocument
  onChange: (id: number | undefined, field: EditableField, value: string | null | number) => void
  onCancel: (id: number | undefined) => void
  onDownloadWord: (document: EditableOutgoingDocument) => void
}

const numericFields: Array<EditableField> = [
  'so_di',
  'type_id',
  'department_id',
  'nguoi_ky_id',
  'urgency_id',
  'confidentiality_id',
  'delivery_id',
  'so_ban'
]

function fieldErrorClass(
  validationErrors: ValidationErrors,
  rowId: number | undefined,
  field: EditableField
): string {
  return rowId !== undefined && validationErrors[rowId]?.[field]
    ? 'border-destructive ring-1 ring-destructive/20'
    : ''
}

function parseValue(field: EditableField, value: string): string | null | number {
  if (!numericFields.includes(field)) return value
  if (value === '') return null
  const parsedValue = Number(value)
  return Number.isNaN(parsedValue) ? null : parsedValue
}

function DocumentTableRow({
  row,
  drafts,
  options,
  validationErrors,
  isSaving,
  isError,
  onChange,
  onCancel,
  onDownloadWord
}: Omit<OutgoingDocumentsTableProps, 'documents' | 'isLoading' | 'getDocumentWithDraft'> & {
  row: EditableOutgoingDocument
}): JSX.Element {
  const status = getDocumentStatus(row)
  const pending = row.isNew || Boolean(row.id && drafts[row.id])
  const input = (
    field: EditableField,
    label: string,
    value: string | number | null | undefined
  ): JSX.Element => (
    <Input
      aria-label={label}
      value={value ?? ''}
      onChange={(event) => onChange(row.id, field, parseValue(field, event.target.value))}
      className={fieldErrorClass(validationErrors, row.id, field)}
    />
  )

  return (
    <TableRow className={cn(row.isNew ? 'bg-amber-50/40' : 'hover:bg-slate-50/50')}>
      <TableCell>{input('so_di', 'Số đi', row.so_di)}</TableCell>
      <TableCell>
        <Input
          aria-label="Số, ký hiệu"
          value={row.so_ky_hieu ?? ''}
          maxLength={100}
          onChange={(event) => onChange(row.id, 'so_ky_hieu', event.target.value)}
          placeholder="Ví dụ: 12/CV-UBND…"
          className={fieldErrorClass(validationErrors, row.id, 'so_ky_hieu')}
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
          onChange={(event) => onChange(row.id, 'ngay_ban_hanh', event.target.value)}
          className={cn('w-27', fieldErrorClass(validationErrors, row.id, 'ngay_ban_hanh'))}
        />
      </TableCell>
      <TableCell>
        <SearchableInputGroup
          id={`type_id-${row.id}`}
          aria-label="Loại văn bản"
          options={options.documentTypes}
          value={row.type_id}
          onValueChange={(value) => onChange(row.id, 'type_id', value)}
          loading={isSaving}
          error={isError || Boolean(row.id !== undefined && validationErrors[row.id]?.type_id)}
        />
      </TableCell>
      <TableCell>
        <Input
          aria-label="Trích yếu nội dung"
          value={row.trich_yeu ?? ''}
          onChange={(event) => onChange(row.id, 'trich_yeu', event.target.value)}
          placeholder="Nhập trích yếu…"
          className={fieldErrorClass(validationErrors, row.id, 'trich_yeu')}
        />
      </TableCell>
      <TableCell>
        <SearchableInputGroup
          id={`department_id-${row.id}`}
          aria-label="Đơn vị soạn thảo"
          options={options.departments}
          value={row.department_id ?? null}
          onValueChange={(value) => onChange(row.id, 'department_id', value)}
          loading={isSaving}
          error={
            isError || Boolean(row.id !== undefined && validationErrors[row.id]?.department_id)
          }
        />
      </TableCell>
      <TableCell>
        <SearchableInputGroup
          id={`nguoi_ky_id-${row.id}`}
          aria-label="Người ký"
          options={options.people}
          value={row.nguoi_ky_id ?? null}
          onValueChange={(value) => onChange(row.id, 'nguoi_ky_id', value)}
          loading={isSaving}
          error={isError || Boolean(row.id !== undefined && validationErrors[row.id]?.nguoi_ky_id)}
        />
      </TableCell>
      <TableCell>{input('kinh_gui', 'Kính gửi', row.kinh_gui)}</TableCell>
      <TableCell>{input('noi_nhan', 'Nơi nhận', row.noi_nhan)}</TableCell>
      <TableCell>
        <SearchableInputGroup
          id={`urgency_id-${row.id}`}
          aria-label="Độ khẩn"
          options={options.urgencyLevels}
          value={row.urgency_id ?? null}
          onValueChange={(value) => onChange(row.id, 'urgency_id', value)}
          loading={isSaving}
          error={isError || Boolean(row.id !== undefined && validationErrors[row.id]?.urgency_id)}
        />
      </TableCell>
      <TableCell>
        <SearchableInputGroup
          id={`confidentiality_id-${row.id}`}
          aria-label="Độ mật"
          options={options.confidentialityLevels}
          value={row.confidentiality_id ?? null}
          onValueChange={(value) => onChange(row.id, 'confidentiality_id', value)}
          loading={isSaving}
          error={
            isError || Boolean(row.id !== undefined && validationErrors[row.id]?.confidentiality_id)
          }
        />
      </TableCell>
      <TableCell>
        <SearchableInputGroup
          id={`delivery_id-${row.id}`}
          aria-label="Phương thức gửi"
          options={options.deliveryMethods}
          value={row.delivery_id ?? null}
          onValueChange={(value) => onChange(row.id, 'delivery_id', value)}
          loading={isSaving}
          error={isError || Boolean(row.id !== undefined && validationErrors[row.id]?.delivery_id)}
        />
      </TableCell>
      <TableCell>
        <Input
          aria-label="Ngày gửi"
          type="date"
          value={row.ngay_gui ?? ''}
          onChange={(event) => onChange(row.id, 'ngay_gui', event.target.value)}
          className="w-27"
        />
      </TableCell>
      <TableCell>{input('so_ban', 'Số bản', row.so_ban)}</TableCell>
      <TableCell>{input('link_file', 'File đính kèm', row.link_file)}</TableCell>
      <TableCell>{input('ghi_chu', 'Ghi chú', row.ghi_chu)}</TableCell>
      <TableCell className="text-center">
        <div className="flex flex-wrap items-center justify-center gap-1">
          {!row.isNew && (
            <Button
              size="sm"
              variant="outline"
              className="gap-1 px-2"
              onClick={() => onDownloadWord(row)}
            >
              <Download aria-hidden="true" className="h-3.5 w-3.5" />
              Tải xuống
            </Button>
          )}
          {pending && (
            <Button
              size="sm"
              variant="ghost"
              aria-label={`Hủy thay đổi văn bản số ${row.so_di}`}
              className="px-2"
              onClick={() => onCancel(row.id)}
            >
              <X aria-hidden="true" className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      </TableCell>
    </TableRow>
  )
}

export function OutgoingDocumentsTable({
  documents,
  drafts,
  options,
  validationErrors,
  isSaving,
  isLoading,
  isError,
  getDocumentWithDraft,
  onChange,
  onCancel,
  onDownloadWord
}: OutgoingDocumentsTableProps): JSX.Element {
  return (
    <div className="overflow-x-auto rounded-lg border" aria-busy={isLoading}>
      <Table className="min-w-[1800px]">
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
            {[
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
            ].map((heading) => (
              <TableHead key={heading} className="min-w-28 font-medium">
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
            documents.map((sourceRow) => (
              <DocumentTableRow
                key={sourceRow.id}
                row={getDocumentWithDraft(sourceRow)}
                drafts={drafts}
                options={options}
                validationErrors={validationErrors}
                isSaving={isSaving}
                isError={isError}
                onChange={onChange}
                onCancel={onCancel}
                onDownloadWord={onDownloadWord}
              />
            ))
          )}
        </TableBody>
      </Table>
    </div>
  )
}
