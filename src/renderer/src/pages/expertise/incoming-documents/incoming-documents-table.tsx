import { memo } from 'react'
import type { JSX } from 'react'
import { Download, Trash2, X } from 'lucide-react'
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
  ConfidentialityRelationInput,
  DepartmentRelationInput,
  DocumentTypeRelationInput,
  PartnerRelationInput,
  PeopleRelationInput,
  RequirementRelationInput,
  UrgencyRelationInput,
  type UrgencyRelationValue
} from '@/components/catalog-relation-combobox'
import { cn } from '@/lib/utils'
import { IncomingDocumentsData } from '@shared/type'
import { resolveUrgencyColor } from '@shared/urgency-color'
import { getIncomingDocumentStatus, type IncomingRelationKey } from './incoming-documents-utils'

export type EditableIncomingDocument = IncomingDocumentsData & { isNew?: boolean }
export type EditableIncomingField = keyof Omit<IncomingDocumentsData, 'id' | 'created_at'>
export type IncomingValidationErrors = Record<
  number,
  Partial<Record<EditableIncomingField, string>>
>

interface IncomingDocumentRowProps {
  row: EditableIncomingDocument
  hasDraft: boolean
  isActiveEditing: boolean
  rowErrors?: Partial<Record<EditableIncomingField, string>>
  onChange: (
    id: number | undefined,
    field: EditableIncomingField,
    value: string | number | null
  ) => void
  onRelationChange: (
    id: number | undefined,
    relation: IncomingRelationKey,
    value: UrgencyRelationValue
  ) => void
  onCancel: (id: number | undefined) => void
  onDownloadWord: (row: EditableIncomingDocument) => void
  onDelete: (row: EditableIncomingDocument) => void
}

const IncomingDocumentRow = memo(function IncomingDocumentRow({
  row,
  hasDraft,
  isActiveEditing,
  rowErrors,
  onChange,
  onRelationChange,
  onCancel,
  onDownloadWord,
  onDelete
}: IncomingDocumentRowProps): JSX.Element {
  const status = getIncomingDocumentStatus(row)
  const fieldErrorClass = (field: EditableIncomingField): string =>
    rowErrors?.[field] ? 'border-destructive ring-1 ring-destructive/20' : ''

  return (
    <TableRow
      className={cn(
        'h-4',
        isActiveEditing
          ? 'bg-blue-50/70 hover:bg-blue-50'
          : row.isNew
            ? 'bg-amber-50/40 hover:bg-amber-50/60'
            : 'hover:bg-slate-50/50'
      )}
    >
      {/* TIẾP NHẬN */}
      <TableCell className="border-r text-center font-medium">
        <Input
          id={`incoming-${row.id}-so-den`}
          name={`incoming-${row.id}-so-den`}
          type="number"
          aria-label="Số đến"
          value={row.so_den ?? ''}
          onChange={(e) => onChange(row.id, 'so_den', e.target.value)}
          min={1}
          step={1}
          placeholder="Số đến"
          className={fieldErrorClass('so_den')}
        />
      </TableCell>

      <TableCell className="border-r text-center">
        <Input
          id={`incoming-${row.id}-ngay-den`}
          name={`incoming-${row.id}-ngay-den`}
          type="date"
          aria-label="Ngày đến"
          value={row.ngay_den ?? ''}
          onChange={(e) => onChange(row.id, 'ngay_den', e.target.value || null)}
          className={cn('w-34', fieldErrorClass('ngay_den'))}
        />
      </TableCell>

      {/* TÌNH TRẠNG */}
      <TableCell className="border-r">
        <Badge
          variant="outline"
          className={cn('gap-1.5 px-2.5 py-1 whitespace-nowrap', status.className)}
        >
          {status.label}
        </Badge>
      </TableCell>

      {/* VĂN BẢN ĐẾN */}
      <TableCell>
        <PartnerRelationInput
          id={`incoming-${row.id}-partner`}
          aria-label="Cơ quan gửi"
          value={{ id: row.partner_id ?? null, label: row.partner_name ?? null }}
          onValueChange={(value) => onRelationChange(row.id, 'partner', value)}
          placeholder="Cơ quan gửi…"
          invalid={Boolean(rowErrors?.partner_id || rowErrors?.partner_name)}
        />
      </TableCell>

      <TableCell>
        <Input
          value={row.so_ky_hieu_goc ?? ''}
          onChange={(e) => onChange(row.id, 'so_ky_hieu_goc', e.target.value)}
          maxLength={100}
          className={cn('h-8', fieldErrorClass('so_ky_hieu_goc'))}
          placeholder="Số, ký hiệu…"
          aria-label="Số, ký hiệu văn bản"
        />
      </TableCell>

      <TableCell className="text-center">
        <Input
          type="date"
          value={row.ngay_van_ban ?? ''}
          aria-label="Ngày văn bản"
          onChange={(e) => onChange(row.id, 'ngay_van_ban', e.target.value || null)}
          className={cn('w-34', fieldErrorClass('ngay_van_ban'))}
        />
      </TableCell>

      <TableCell>
        <DocumentTypeRelationInput
          id={`incoming-${row.id}-type`}
          aria-label="Loại văn bản"
          value={{ id: row.type_id ?? null, label: row.type_name ?? null }}
          onValueChange={(value) => onRelationChange(row.id, 'type', value)}
          placeholder="Loại văn bản…"
          invalid={Boolean(rowErrors?.type_id || rowErrors?.type_name)}
        />
      </TableCell>

      <TableCell>
        <Input
          value={row.trich_yeu ?? ''}
          onChange={(e) => onChange(row.id, 'trich_yeu', e.target.value)}
          className={cn('h-8', fieldErrorClass('trich_yeu'))}
          placeholder="Trích yếu nội dung…"
          aria-label="Trích yếu nội dung"
        />
      </TableCell>

      <TableCell className="text-center">
        <UrgencyRelationInput
          id={`incoming-${row.id}-urgency`}
          aria-label="Độ khẩn"
          value={{ id: row.urgency_id ?? null, label: row.urgency_name ?? null }}
          accentColor={resolveUrgencyColor(row.urgency_color, row.urgency_days)}
          onValueChange={(value) => onRelationChange(row.id, 'urgency', value)}
          placeholder="Độ khẩn…"
          invalid={Boolean(rowErrors?.urgency_id || rowErrors?.urgency_name)}
        />
      </TableCell>

      <TableCell className="text-center">
        <ConfidentialityRelationInput
          id={`incoming-${row.id}-confidentiality`}
          aria-label="Độ mật"
          value={{ id: row.confidentiality_id ?? null, label: row.confidentiality_name ?? null }}
          onValueChange={(value) => onRelationChange(row.id, 'confidentiality', value)}
          placeholder="Độ mật…"
          invalid={Boolean(rowErrors?.confidentiality_id || rowErrors?.confidentiality_name)}
        />
      </TableCell>

      {/* GIAO VÀ XỬ LÝ */}
      <TableCell>
        <RequirementRelationInput
          id={`incoming-${row.id}-requirement`}
          aria-label="Yêu cầu"
          value={{ id: row.requirement_id ?? null, label: row.requirement_name ?? null }}
          onValueChange={(value) => onRelationChange(row.id, 'requirement', value)}
          placeholder="Yêu cầu…"
          invalid={Boolean(rowErrors?.requirement_id || rowErrors?.requirement_name)}
        />
      </TableCell>

      <TableCell>
        <Input
          value={row.y_kien ?? ''}
          onChange={(e) => onChange(row.id, 'y_kien', e.target.value)}
          className="h-8"
          placeholder="Ý kiến chỉ đạo…"
          aria-label="Ý kiến chỉ đạo"
        />
      </TableCell>

      <TableCell className="text-center">
        <DepartmentRelationInput
          id={`incoming-${row.id}-department`}
          aria-label="Đơn vị chủ trì"
          value={{ id: row.department_id ?? null, label: row.department_name ?? null }}
          onValueChange={(value) => onRelationChange(row.id, 'department', value)}
          placeholder="Đơn vị chủ trì…"
          invalid={Boolean(rowErrors?.department_id || rowErrors?.department_name)}
        />
      </TableCell>

      <TableCell>
        <PeopleRelationInput
          id={`incoming-${row.id}-people`}
          aria-label="Người xử lý"
          value={{ id: row.people_id ?? null, label: row.people_name ?? null }}
          preferredDepartmentId={row.department_id ?? null}
          onValueChange={(value) => onRelationChange(row.id, 'people', value)}
          placeholder="Người xử lý…"
          invalid={Boolean(rowErrors?.people_id || rowErrors?.people_name)}
        />
      </TableCell>

      <TableCell>
        <Input
          type="date"
          value={row.han_xu_ly ?? ''}
          aria-label="Hạn xử lý"
          onChange={(e) => onChange(row.id, 'han_xu_ly', e.target.value || null)}
          className={cn('w-34', fieldErrorClass('han_xu_ly'))}
        />
      </TableCell>

      <TableCell className="text-center">
        <Input
          type="date"
          value={row.ngay_hoan_thanh ?? ''}
          aria-label="Ngày hoàn thành"
          onChange={(e) => onChange(row.id, 'ngay_hoan_thanh', e.target.value || null)}
          className={cn('w-34', fieldErrorClass('ngay_hoan_thanh'))}
        />
      </TableCell>

      <TableCell className="text-center">
        <Input
          value={row.ghi_chu ?? ''}
          onChange={(e) => onChange(row.id, 'ghi_chu', e.target.value)}
          placeholder="Kết quả / ghi chú…"
          aria-label="Kết quả hoặc ghi chú"
        />
      </TableCell>

      <TableCell className="text-center">
        <div className="flex items-center justify-center gap-1">
          {!row.isNew ? (
            <>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => onDownloadWord(row)}
                title="Tải xuống Word"
              >
                <Download data-icon="inline-start" aria-hidden="true" />
                Tải xuống
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => onDelete(row)}
                aria-label={`Xóa văn bản đến ${row.so_den ?? row.id ?? ''}`}
                title="Xóa văn bản"
                className="text-destructive hover:bg-destructive/10 hover:text-destructive"
              >
                <Trash2 aria-hidden="true" className="size-4" />
              </Button>
            </>
          ) : null}
          {row.isNew || hasDraft ? (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => onCancel(row.id)}
              aria-label={`Hủy thay đổi văn bản ${row.so_den ?? ''}`}
              title="Hủy thay đổi"
            >
              <X aria-hidden="true" />
            </Button>
          ) : null}
        </div>
      </TableCell>
    </TableRow>
  )
})

interface IncomingDocumentsTableProps {
  documents: EditableIncomingDocument[]
  drafts: Record<number, Partial<IncomingDocumentsData>>
  activeEditingId: number | null
  validationErrors: IncomingValidationErrors
  isPending: boolean
  isError: boolean
  getDocumentWithDraft: (document: EditableIncomingDocument) => EditableIncomingDocument
  onChange: (
    id: number | undefined,
    field: EditableIncomingField,
    value: string | number | null
  ) => void
  onRelationChange: (
    id: number | undefined,
    relation: IncomingRelationKey,
    value: UrgencyRelationValue
  ) => void
  onCancel: (id: number | undefined) => void
  onDownloadWord: (row: EditableIncomingDocument) => void
  onDelete: (row: EditableIncomingDocument) => void
}

export function IncomingDocumentsTable({
  documents,
  drafts,
  activeEditingId,
  validationErrors,
  isPending,
  isError,
  getDocumentWithDraft,
  onChange,
  onRelationChange,
  onCancel,
  onDownloadWord,
  onDelete
}: IncomingDocumentsTableProps): JSX.Element {
  return (
    <div className="overflow-x-auto rounded-lg border">
      <Table>
        <caption className="sr-only">Danh sách công văn đến</caption>
        <TableHeader>
          <TableRow className="bg-slate-50 hover:bg-slate-50">
            <TableHead
              colSpan={2}
              className="border-r bg-blue-50 text-center font-semibold text-slate-700"
            >
              TIẾP NHẬN
            </TableHead>
            <TableHead
              colSpan={1}
              className="border-r bg-emerald-50 text-center font-semibold text-slate-700"
            >
              TÌNH TRẠNG
            </TableHead>
            <TableHead
              colSpan={7}
              className="bg-violet-50 text-center font-semibold text-slate-700"
            >
              VĂN BẢN ĐẾN
            </TableHead>
            <TableHead
              colSpan={8}
              className="bg-[#FBC49F] text-center font-semibold text-[#B95E19]"
            >
              Giao và xử lý
            </TableHead>
          </TableRow>

          <TableRow className="bg-slate-50/80">
            <TableHead className="min-w-24 border-r text-center font-medium">Số đến</TableHead>
            <TableHead className="border-r text-center font-medium">Ngày đến</TableHead>
            <TableHead className="border-r bg-emerald-50/50 text-center font-medium">
              Tình trạng
            </TableHead>
            <TableHead className="min-w-44 font-medium">Cơ quan gửi</TableHead>
            <TableHead className="min-w-36 font-medium">Số, ký hiệu văn bản</TableHead>
            <TableHead className="text-center font-medium">Ngày văn bản</TableHead>
            <TableHead className="min-w-40 font-medium">Loại văn bản</TableHead>
            <TableHead className="min-w-52 font-medium">Trích yếu nội dung</TableHead>
            <TableHead className="min-w-36 text-center font-medium">Độ khẩn</TableHead>
            <TableHead className="min-w-36 text-center font-medium">Độ mật</TableHead>

            <TableHead className="min-w-40 bg-[#FDE9DF] font-medium text-[#D18B3E]">
              Yêu cầu
            </TableHead>
            <TableHead className="min-w-44 bg-[#FDE9DF] font-medium text-[#D18B3E]">
              Ý kiến chỉ đạo
            </TableHead>
            <TableHead className="min-w-44 bg-[#FDE9DF] text-center font-medium text-[#D18B3E]">
              Đơn vị chủ trì
            </TableHead>
            <TableHead className="min-w-40 bg-[#FDE9DF] font-medium text-[#D18B3E]">
              Người xử lý
            </TableHead>
            <TableHead className="min-w-36 bg-[#FDE9DF] font-medium text-[#D18B3E]">
              Hạn xử lý
            </TableHead>
            <TableHead className="bg-[#FDE9DF] text-center font-medium text-[#D18B3E]">
              Ngày hoàn thành
            </TableHead>
            <TableHead className="min-w-40 bg-[#FDE9DF] text-center font-medium text-[#D18B3E]">
              Kết quả/ghi chú
            </TableHead>
            <TableHead className="min-w-44 text-center font-medium">Thao tác</TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {isPending && documents.length === 0 ? (
            <TableRow>
              <TableCell colSpan={18} className="h-24 text-center text-muted-foreground">
                Đang tải danh sách…
              </TableCell>
            </TableRow>
          ) : isError && documents.length === 0 ? (
            <TableRow>
              <TableCell colSpan={18} className="h-24 text-center text-destructive">
                Không thể tải danh sách. Vui lòng thử lại.
              </TableCell>
            </TableRow>
          ) : documents.length === 0 ? (
            <TableRow>
              <TableCell colSpan={18} className="h-24 text-center text-muted-foreground">
                Không có văn bản phù hợp.
              </TableCell>
            </TableRow>
          ) : (
            documents.map((sourceRow) => {
              const row = getDocumentWithDraft(sourceRow)
              const rowId = row.id
              return (
                <IncomingDocumentRow
                  key={rowId}
                  row={row}
                  hasDraft={Boolean(rowId && drafts[rowId])}
                  isActiveEditing={rowId === activeEditingId}
                  rowErrors={rowId !== undefined ? validationErrors[rowId] : undefined}
                  onChange={onChange}
                  onRelationChange={onRelationChange}
                  onCancel={onCancel}
                  onDownloadWord={onDownloadWord}
                  onDelete={onDelete}
                />
              )
            })
          )}
        </TableBody>
      </Table>
    </div>
  )
}
