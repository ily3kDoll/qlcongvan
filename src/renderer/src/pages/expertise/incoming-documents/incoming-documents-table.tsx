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
  DepartmentQuickFillInput,
  DocumentTypeQuickFillInput,
  PartnerQuickFillInput,
  PeopleQuickFillInput,
  RequirementQuickFillInput,
  UrgencyQuickFillInput
} from '@/components/catalog-quick-fill-input'
import { cn } from '@/lib/utils'
import { IncomingDocumentsData } from '@shared/type'
import { getIncomingDocumentStatus } from './incoming-documents-utils'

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
  onCancel: (id: number | undefined) => void
  onDownloadWord: (row: EditableIncomingDocument) => void
}

const IncomingDocumentRow = memo(function IncomingDocumentRow({
  row,
  hasDraft,
  isActiveEditing,
  rowErrors,
  onChange,
  onCancel,
  onDownloadWord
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
        <PartnerQuickFillInput
          id={`incoming-${row.id}-co-quan-gui`}
          aria-label="Cơ quan gửi"
          value={row.co_quan_gui ?? ''}
          onValueChange={(value) => onChange(row.id, 'co_quan_gui', value)}
          placeholder="Cơ quan gửi…"
          invalid={Boolean(rowErrors?.co_quan_gui)}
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
        <DocumentTypeQuickFillInput
          id={`incoming-${row.id}-loai-van-ban`}
          aria-label="Loại văn bản"
          value={row.loai_van_ban ?? ''}
          onValueChange={(value) => onChange(row.id, 'loai_van_ban', value)}
          placeholder="Loại văn bản…"
          invalid={Boolean(rowErrors?.loai_van_ban)}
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
        <UrgencyQuickFillInput
          id={`incoming-${row.id}-do-khan`}
          aria-label="Độ khẩn"
          value={row.do_khan ?? ''}
          onValueChange={(value) => onChange(row.id, 'do_khan', value)}
          placeholder="Độ khẩn…"
          invalid={Boolean(rowErrors?.do_khan)}
        />
      </TableCell>

      <TableCell className="text-center">
        <ConfidentialityQuickFillInput
          id={`incoming-${row.id}-do-mat`}
          aria-label="Độ mật"
          value={row.do_mat ?? ''}
          onValueChange={(value) => onChange(row.id, 'do_mat', value)}
          placeholder="Độ mật…"
          invalid={Boolean(rowErrors?.do_mat)}
        />
      </TableCell>

      {/* GIAO VÀ XỬ LÝ */}
      <TableCell>
        <RequirementQuickFillInput
          id={`incoming-${row.id}-yeu-cau`}
          aria-label="Yêu cầu"
          value={row.yeu_cau ?? ''}
          onValueChange={(value) => onChange(row.id, 'yeu_cau', value)}
          placeholder="Yêu cầu…"
          invalid={Boolean(rowErrors?.yeu_cau)}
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
        <DepartmentQuickFillInput
          id={`incoming-${row.id}-don-vi-chu-tri`}
          aria-label="Đơn vị chủ trì"
          value={row.don_vi_chu_tri ?? ''}
          onValueChange={(value) => onChange(row.id, 'don_vi_chu_tri', value)}
          placeholder="Đơn vị chủ trì…"
          invalid={Boolean(rowErrors?.don_vi_chu_tri)}
        />
      </TableCell>

      <TableCell>
        <PeopleQuickFillInput
          id={`incoming-${row.id}-nguoi-xu-ly`}
          aria-label="Người xử lý"
          value={row.nguoi_xu_ly ?? ''}
          onValueChange={(value) => onChange(row.id, 'nguoi_xu_ly', value)}
          placeholder="Người xử lý…"
          invalid={Boolean(rowErrors?.nguoi_xu_ly)}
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
        <div className="flex flex-wrap items-center justify-center gap-1">
          {!row.isNew ? (
            <Button
              size="sm"
              variant="outline"
              onClick={() => onDownloadWord(row)}
              title="Tải xuống Word"
            >
              <Download data-icon="inline-start" aria-hidden="true" />
              Tải xuống
            </Button>
          ) : null}
          {row.isNew || hasDraft ? (
            <Button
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
  onCancel: (id: number | undefined) => void
  onDownloadWord: (row: EditableIncomingDocument) => void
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
  onCancel,
  onDownloadWord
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
            <TableHead className="w-36 text-center font-medium">Thao tác</TableHead>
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
