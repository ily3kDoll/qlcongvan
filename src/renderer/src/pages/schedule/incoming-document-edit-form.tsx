import { useEffect } from 'react'
import { useForm } from '@tanstack/react-form'
import { toast } from 'sonner'
import { IncomingDocumentsData } from '@shared/type'
import { useUpdateIncomingDocument } from '@/apis/incoming-documents'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import {
  ConfidentialityQuickFillInput,
  DeliveryMethodQuickFillInput,
  DepartmentQuickFillInput,
  DocumentTypeQuickFillInput,
  PartnerQuickFillInput,
  PeopleQuickFillInput,
  RequirementQuickFillInput,
  UrgencyQuickFillInput
} from '@/components/catalog-quick-fill-input'
import { IncomingDocumentsFormValues, incomingDocumentsSchema } from '@/schemas/incoming-documents'
import { toDateInputValue } from '@/lib/date'

interface IncomingDocumentFormModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  document: IncomingDocumentsData | null
}

const mapDocToFormValues = (doc?: IncomingDocumentsData | null): IncomingDocumentsFormValues => ({
  so_den: doc?.so_den ?? null,
  ngay_den: doc?.ngay_den ? toDateInputValue(doc.ngay_den) : null,
  co_quan_gui: doc?.co_quan_gui ?? null,
  so_ky_hieu_goc: doc?.so_ky_hieu_goc ?? null,
  ngay_van_ban: doc?.ngay_van_ban ? toDateInputValue(doc.ngay_van_ban) : null,
  loai_van_ban: doc?.loai_van_ban ?? null,
  trich_yeu: doc?.trich_yeu ?? null,
  do_khan: doc?.do_khan ?? null,
  do_mat: doc?.do_mat ?? null,
  hinh_thuc_nhan: doc?.hinh_thuc_nhan ?? null,
  yeu_cau: doc?.yeu_cau ?? null,
  y_kien: doc?.y_kien ?? null,
  don_vi_chu_tri: doc?.don_vi_chu_tri ?? null,
  nguoi_xu_ly: doc?.nguoi_xu_ly ?? null,
  han_xu_ly: doc?.han_xu_ly ? toDateInputValue(doc.han_xu_ly) : null,
  ngay_hoan_thanh: doc?.ngay_hoan_thanh ? toDateInputValue(doc.ngay_hoan_thanh) : null,
  ghi_chu: doc?.ghi_chu ?? null
})

const normalizeOptionalText = (value?: string | null): string | null => {
  const trimmed = value?.trim()
  return trimmed ? trimmed : null
}

export function IncomingDocumentFormModal({
  open,
  onOpenChange,
  document
}: IncomingDocumentFormModalProps): React.JSX.Element {
  const updateMutation = useUpdateIncomingDocument()

  const form = useForm({
    defaultValues: mapDocToFormValues(document),
    validators: { onChange: incomingDocumentsSchema },
    onSubmit: async ({ value }) => {
      if (!document || document.id == null) return
      try {
        const { created_at: _ignored, ...payload } = value
        void _ignored
        await updateMutation.mutateAsync({
          id: document.id,
          data: {
            ...payload,
            co_quan_gui: normalizeOptionalText(payload.co_quan_gui),
            so_ky_hieu_goc: normalizeOptionalText(payload.so_ky_hieu_goc),
            loai_van_ban: normalizeOptionalText(payload.loai_van_ban),
            trich_yeu: normalizeOptionalText(payload.trich_yeu),
            do_khan: normalizeOptionalText(payload.do_khan),
            do_mat: normalizeOptionalText(payload.do_mat),
            hinh_thuc_nhan: normalizeOptionalText(payload.hinh_thuc_nhan),
            yeu_cau: normalizeOptionalText(payload.yeu_cau),
            y_kien: normalizeOptionalText(payload.y_kien),
            don_vi_chu_tri: normalizeOptionalText(payload.don_vi_chu_tri),
            nguoi_xu_ly: normalizeOptionalText(payload.nguoi_xu_ly),
            ghi_chu: normalizeOptionalText(payload.ghi_chu)
          }
        })
        toast.success('Đã cập nhật văn bản đến')
        onOpenChange(false)
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Cập nhật văn bản đến thất bại')
      }
    }
  })

  useEffect(() => {
    if (!open || !document) return
    form.reset(mapDocToFormValues(document))
  }, [document, open, form])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>
            {document
              ? `Chi tiết văn bản đến${document.so_den != null ? ` #${document.so_den}` : ''}`
              : 'Chi tiết văn bản đến'}
          </DialogTitle>
          <DialogDescription>
            Chỉnh sửa thông tin văn bản đến và nhấn Lưu thay đổi để cập nhật.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={(event) => {
            event.preventDefault()
            event.stopPropagation()
            form.handleSubmit()
          }}
          className="flex flex-col gap-4"
        >
          <FieldGroup>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {/* Số đến */}
              <form.Field name="so_den">
                {(field) => {
                  const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                  return (
                    <Field data-invalid={isInvalid}>
                      <FieldLabel htmlFor={field.name}>Số đến</FieldLabel>
                      <Input
                        id={field.name}
                        name={field.name}
                        type="number"
                        min={1}
                        step={1}
                        value={field.state.value ?? ''}
                        onBlur={field.handleBlur}
                        onChange={(event) => {
                          const raw = event.target.value
                          if (raw === '') {
                            field.handleChange(null)
                            return
                          }
                          const parsed = Number(raw)
                          field.handleChange(Number.isNaN(parsed) ? null : parsed)
                        }}
                        aria-invalid={isInvalid}
                      />
                      {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                    </Field>
                  )
                }}
              </form.Field>

              {/* Ngày đến */}
              <form.Field name="ngay_den">
                {(field) => {
                  const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                  return (
                    <Field data-invalid={isInvalid}>
                      <FieldLabel htmlFor={field.name}>Ngày đến</FieldLabel>
                      <Input
                        id={field.name}
                        name={field.name}
                        type="date"
                        value={field.state.value ?? ''}
                        onBlur={field.handleBlur}
                        onChange={(event) =>
                          field.handleChange(event.target.value === '' ? null : event.target.value)
                        }
                        aria-invalid={isInvalid}
                      />
                      {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                    </Field>
                  )
                }}
              </form.Field>

              {/* Số ký hiệu gốc */}
              <form.Field name="so_ky_hieu_goc">
                {(field) => {
                  const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                  return (
                    <Field data-invalid={isInvalid}>
                      <FieldLabel htmlFor={field.name}>Số ký hiệu gốc</FieldLabel>
                      <Input
                        id={field.name}
                        name={field.name}
                        maxLength={100}
                        value={field.state.value ?? ''}
                        onBlur={field.handleBlur}
                        onChange={(event) => field.handleChange(event.target.value || null)}
                        aria-invalid={isInvalid}
                      />
                      {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                    </Field>
                  )
                }}
              </form.Field>

              {/* Ngày văn bản */}
              <form.Field name="ngay_van_ban">
                {(field) => {
                  const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                  return (
                    <Field data-invalid={isInvalid}>
                      <FieldLabel htmlFor={field.name}>Ngày văn bản</FieldLabel>
                      <Input
                        id={field.name}
                        name={field.name}
                        type="date"
                        value={field.state.value ?? ''}
                        onBlur={field.handleBlur}
                        onChange={(event) =>
                          field.handleChange(event.target.value === '' ? null : event.target.value)
                        }
                        aria-invalid={isInvalid}
                      />
                      {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                    </Field>
                  )
                }}
              </form.Field>

              {/* Cơ quan ban hành */}
              <form.Field name="co_quan_gui">
                {(field) => {
                  const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                  return (
                    <Field data-invalid={isInvalid}>
                      <FieldLabel htmlFor={field.name}>Cơ quan gửi</FieldLabel>
                      <PartnerQuickFillInput
                        id={field.name}
                        name={field.name}
                        aria-label="Cơ quan gửi"
                        value={field.state.value ?? ''}
                        onValueChange={(val) => field.handleChange(val || null)}
                        onBlur={field.handleBlur}
                        placeholder="Nhập hoặc chọn cơ quan gửi"
                        invalid={isInvalid}
                      />
                      {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                    </Field>
                  )
                }}
              </form.Field>

              {/* Loại văn bản */}
              <form.Field name="loai_van_ban">
                {(field) => {
                  const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                  return (
                    <Field data-invalid={isInvalid}>
                      <FieldLabel htmlFor={field.name}>Loại văn bản</FieldLabel>
                      <DocumentTypeQuickFillInput
                        id={field.name}
                        name={field.name}
                        aria-label="Loại văn bản"
                        value={field.state.value ?? ''}
                        onValueChange={(val) => field.handleChange(val || null)}
                        onBlur={field.handleBlur}
                        placeholder="Nhập hoặc chọn loại văn bản"
                        invalid={isInvalid}
                      />
                      {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                    </Field>
                  )
                }}
              </form.Field>

              {/* Độ khẩn */}
              <form.Field name="do_khan">
                {(field) => {
                  const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                  return (
                    <Field data-invalid={isInvalid}>
                      <FieldLabel htmlFor={field.name}>Độ khẩn</FieldLabel>
                      <UrgencyQuickFillInput
                        id={field.name}
                        name={field.name}
                        aria-label="Độ khẩn"
                        value={field.state.value ?? ''}
                        onValueChange={(val) => field.handleChange(val || null)}
                        onBlur={field.handleBlur}
                        placeholder="Nhập hoặc chọn độ khẩn"
                        invalid={isInvalid}
                      />
                      {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                    </Field>
                  )
                }}
              </form.Field>

              {/* Độ mật */}
              <form.Field name="do_mat">
                {(field) => {
                  const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                  return (
                    <Field data-invalid={isInvalid}>
                      <FieldLabel htmlFor={field.name}>Độ mật</FieldLabel>
                      <ConfidentialityQuickFillInput
                        id={field.name}
                        name={field.name}
                        aria-label="Độ mật"
                        value={field.state.value ?? ''}
                        onValueChange={(val) => field.handleChange(val || null)}
                        onBlur={field.handleBlur}
                        placeholder="Nhập hoặc chọn độ mật"
                        invalid={isInvalid}
                      />
                      {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                    </Field>
                  )
                }}
              </form.Field>

              {/* Hình thức nhận */}
              <form.Field name="hinh_thuc_nhan">
                {(field) => {
                  const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                  return (
                    <Field data-invalid={isInvalid}>
                      <FieldLabel htmlFor={field.name}>Hình thức nhận</FieldLabel>
                      <DeliveryMethodQuickFillInput
                        id={field.name}
                        name={field.name}
                        aria-label="Hình thức nhận"
                        value={field.state.value ?? ''}
                        onValueChange={(val) => field.handleChange(val || null)}
                        onBlur={field.handleBlur}
                        placeholder="Nhập hoặc chọn hình thức"
                        invalid={isInvalid}
                      />
                      {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                    </Field>
                  )
                }}
              </form.Field>

              {/* Yêu cầu xử lý */}
              <form.Field name="yeu_cau">
                {(field) => {
                  const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                  return (
                    <Field data-invalid={isInvalid}>
                      <FieldLabel htmlFor={field.name}>Yêu cầu xử lý</FieldLabel>
                      <RequirementQuickFillInput
                        id={field.name}
                        name={field.name}
                        aria-label="Yêu cầu xử lý"
                        value={field.state.value ?? ''}
                        onValueChange={(val) => field.handleChange(val || null)}
                        onBlur={field.handleBlur}
                        placeholder="Nhập hoặc chọn yêu cầu"
                        invalid={isInvalid}
                      />
                      {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                    </Field>
                  )
                }}
              </form.Field>

              {/* Đơn vị chủ trì */}
              <form.Field name="don_vi_chu_tri">
                {(field) => {
                  const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                  return (
                    <Field data-invalid={isInvalid}>
                      <FieldLabel htmlFor={field.name}>Đơn vị chủ trì</FieldLabel>
                      <DepartmentQuickFillInput
                        id={field.name}
                        name={field.name}
                        aria-label="Đơn vị chủ trì"
                        value={field.state.value ?? ''}
                        onValueChange={(val) => field.handleChange(val || null)}
                        onBlur={field.handleBlur}
                        placeholder="Nhập hoặc chọn đơn vị"
                        invalid={isInvalid}
                      />
                      {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                    </Field>
                  )
                }}
              </form.Field>

              {/* Người xử lý */}
              <form.Field name="nguoi_xu_ly">
                {(field) => {
                  const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                  return (
                    <Field data-invalid={isInvalid}>
                      <FieldLabel htmlFor={field.name}>Người xử lý</FieldLabel>
                      <PeopleQuickFillInput
                        id={field.name}
                        name={field.name}
                        aria-label="Người xử lý"
                        value={field.state.value ?? ''}
                        onValueChange={(val) => field.handleChange(val || null)}
                        onBlur={field.handleBlur}
                        placeholder="Nhập hoặc chọn người xử lý"
                        invalid={isInvalid}
                      />
                      {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                    </Field>
                  )
                }}
              </form.Field>

              {/* Hạn xử lý */}
              <form.Field name="han_xu_ly">
                {(field) => {
                  const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                  return (
                    <Field data-invalid={isInvalid}>
                      <FieldLabel htmlFor={field.name}>Hạn xử lý</FieldLabel>
                      <Input
                        id={field.name}
                        name={field.name}
                        type="date"
                        value={field.state.value ?? ''}
                        onBlur={field.handleBlur}
                        onChange={(event) =>
                          field.handleChange(event.target.value === '' ? null : event.target.value)
                        }
                        aria-invalid={isInvalid}
                      />
                      {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                    </Field>
                  )
                }}
              </form.Field>

              {/* Ngày hoàn thành */}
              <form.Field name="ngay_hoan_thanh">
                {(field) => {
                  const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                  return (
                    <Field data-invalid={isInvalid}>
                      <FieldLabel htmlFor={field.name}>Ngày hoàn thành</FieldLabel>
                      <Input
                        id={field.name}
                        name={field.name}
                        type="date"
                        value={field.state.value ?? ''}
                        onBlur={field.handleBlur}
                        onChange={(event) =>
                          field.handleChange(event.target.value === '' ? null : event.target.value)
                        }
                        aria-invalid={isInvalid}
                      />
                      {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                    </Field>
                  )
                }}
              </form.Field>
            </div>

            {/* Trích yếu */}
            <form.Field name="trich_yeu">
              {(field) => {
                const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                return (
                  <Field data-invalid={isInvalid}>
                    <FieldLabel htmlFor={field.name}>Trích yếu</FieldLabel>
                    <Textarea
                      id={field.name}
                      name={field.name}
                      rows={3}
                      value={field.state.value ?? ''}
                      onBlur={field.handleBlur}
                      onChange={(event) => field.handleChange(event.target.value || null)}
                      aria-invalid={isInvalid}
                    />
                    {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                  </Field>
                )
              }}
            </form.Field>

            {/* Ý kiến chỉ đạo */}
            <form.Field name="y_kien">
              {(field) => {
                const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                return (
                  <Field data-invalid={isInvalid}>
                    <FieldLabel htmlFor={field.name}>Ý kiến chỉ đạo</FieldLabel>
                    <Textarea
                      id={field.name}
                      name={field.name}
                      rows={2}
                      value={field.state.value ?? ''}
                      onBlur={field.handleBlur}
                      onChange={(event) => field.handleChange(event.target.value || null)}
                      aria-invalid={isInvalid}
                    />
                    {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                  </Field>
                )
              }}
            </form.Field>

            {/* Ghi chú */}
            <form.Field name="ghi_chu">
              {(field) => {
                const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                return (
                  <Field data-invalid={isInvalid}>
                    <FieldLabel htmlFor={field.name}>Ghi chú</FieldLabel>
                    <Textarea
                      id={field.name}
                      name={field.name}
                      rows={2}
                      value={field.state.value ?? ''}
                      onBlur={field.handleBlur}
                      onChange={(event) => field.handleChange(event.target.value || null)}
                      aria-invalid={isInvalid}
                    />
                    {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                  </Field>
                )
              }}
            </form.Field>
          </FieldGroup>

          <DialogFooter className="pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Hủy
            </Button>
            <form.Subscribe selector={(state) => [state.canSubmit, state.isSubmitting]}>
              {([canSubmit, isSubmitting]) => (
                <Button
                  type="submit"
                  disabled={!canSubmit || isSubmitting || updateMutation.isPending}
                >
                  {isSubmitting || updateMutation.isPending ? 'Đang xử lý…' : 'Lưu thay đổi'}
                </Button>
              )}
            </form.Subscribe>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
