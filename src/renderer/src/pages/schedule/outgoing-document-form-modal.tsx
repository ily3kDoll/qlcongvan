import { useEffect } from 'react'
import { useForm } from '@tanstack/react-form'
import { toast } from 'sonner'
import { OutgoingDocumentsData } from '@shared/type'
import { useUpdateOutgoingDocument } from '@/apis/outgoing-documents'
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
  PeopleQuickFillInput,
  UrgencyQuickFillInput
} from '@/components/catalog-quick-fill-input'
import { OutgoingDocumentsFormValues, outgoingDocumentsSchema } from '@/schemas/outgoing-documents'
import { toDateInputValue } from '@/lib/date'

interface OutgoingDocumentFormModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  document: OutgoingDocumentsData | null
}

const mapDocToFormValues = (doc?: OutgoingDocumentsData | null): OutgoingDocumentsFormValues => ({
  so_di: doc?.so_di ?? null,
  so_ky_hieu: doc?.so_ky_hieu ?? null,
  ngay_ban_hanh: doc?.ngay_ban_hanh ? toDateInputValue(doc.ngay_ban_hanh) : null,
  loai_van_ban: doc?.loai_van_ban ?? null,
  trich_yeu: doc?.trich_yeu ?? null,
  don_vi_chu_tri: doc?.don_vi_chu_tri ?? null,
  nguoi_ky: doc?.nguoi_ky ?? null,
  do_khan: doc?.do_khan ?? null,
  do_mat: doc?.do_mat ?? null,
  link_file: doc?.link_file ?? null,
  noi_nhan: doc?.noi_nhan ?? null,
  kinh_gui: doc?.kinh_gui ?? null,
  hinh_thuc_gui: doc?.hinh_thuc_gui ?? null,
  ngay_gui: doc?.ngay_gui ? toDateInputValue(doc.ngay_gui) : null,
  so_ban: doc?.so_ban ?? null,
  ghi_chu: doc?.ghi_chu ?? null
})

const normalizeOptionalText = (value?: string | null): string | null => {
  const trimmed = value?.trim()
  return trimmed ? trimmed : null
}

export function OutgoingDocumentFormModal({
  open,
  onOpenChange,
  document
}: OutgoingDocumentFormModalProps): React.JSX.Element {
  const updateMutation = useUpdateOutgoingDocument()

  const form = useForm({
    defaultValues: mapDocToFormValues(document),
    validators: { onChange: outgoingDocumentsSchema },
    onSubmit: async ({ value }) => {
      if (!document || document.id === undefined) return
      try {
        const { created_at: _ignored, ...payload } = value
        void _ignored
        await updateMutation.mutateAsync({
          id: document.id,
          data: {
            ...payload,
            so_ky_hieu: normalizeOptionalText(payload.so_ky_hieu),
            loai_van_ban: normalizeOptionalText(payload.loai_van_ban),
            trich_yeu: normalizeOptionalText(payload.trich_yeu),
            don_vi_chu_tri: normalizeOptionalText(payload.don_vi_chu_tri),
            nguoi_ky: normalizeOptionalText(payload.nguoi_ky),
            do_khan: normalizeOptionalText(payload.do_khan),
            do_mat: normalizeOptionalText(payload.do_mat),
            hinh_thuc_gui: normalizeOptionalText(payload.hinh_thuc_gui),
            link_file: normalizeOptionalText(payload.link_file),
            noi_nhan: normalizeOptionalText(payload.noi_nhan),
            kinh_gui: normalizeOptionalText(payload.kinh_gui),
            ghi_chu: normalizeOptionalText(payload.ghi_chu)
          }
        })
        toast.success('Đã cập nhật văn bản đi')
        onOpenChange(false)
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Cập nhật văn bản đi thất bại')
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
              ? `Chi tiết văn bản đi${document.so_di != null ? ` #${document.so_di}` : ''}`
              : 'Chi tiết văn bản đi'}
          </DialogTitle>
          <DialogDescription>
            Chỉnh sửa thông tin văn bản đi và nhấn Lưu thay đổi để cập nhật.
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
              {/* Số đi */}
              <form.Field name="so_di">
                {(field) => {
                  const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                  return (
                    <Field data-invalid={isInvalid}>
                      <FieldLabel htmlFor={field.name}>Số đi</FieldLabel>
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

              {/* Số ký hiệu */}
              <form.Field name="so_ky_hieu">
                {(field) => {
                  const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                  return (
                    <Field data-invalid={isInvalid}>
                      <FieldLabel htmlFor={field.name}>Số ký hiệu</FieldLabel>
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

              {/* Ngày ban hành */}
              <form.Field name="ngay_ban_hanh">
                {(field) => {
                  const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                  return (
                    <Field data-invalid={isInvalid}>
                      <FieldLabel htmlFor={field.name}>Ngày ban hành</FieldLabel>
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

              {/* Đơn vị chủ trì */}
              <form.Field name="don_vi_chu_tri">
                {(field) => {
                  const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                  return (
                    <Field data-invalid={isInvalid}>
                      <FieldLabel htmlFor={field.name}>Đơn vị soạn thảo / chủ trì</FieldLabel>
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

              {/* Người ký */}
              <form.Field name="nguoi_ky">
                {(field) => {
                  const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                  return (
                    <Field data-invalid={isInvalid}>
                      <FieldLabel htmlFor={field.name}>Người ký</FieldLabel>
                      <PeopleQuickFillInput
                        id={field.name}
                        name={field.name}
                        aria-label="Người ký"
                        value={field.state.value ?? ''}
                        onValueChange={(val) => field.handleChange(val || null)}
                        onBlur={field.handleBlur}
                        placeholder="Nhập hoặc chọn người ký"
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

              {/* Hình thức gửi */}
              <form.Field name="hinh_thuc_gui">
                {(field) => {
                  const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                  return (
                    <Field data-invalid={isInvalid}>
                      <FieldLabel htmlFor={field.name}>Phương thức gửi</FieldLabel>
                      <DeliveryMethodQuickFillInput
                        id={field.name}
                        name={field.name}
                        aria-label="Phương thức gửi"
                        value={field.state.value ?? ''}
                        onValueChange={(val) => field.handleChange(val || null)}
                        onBlur={field.handleBlur}
                        placeholder="Nhập hoặc chọn phương thức"
                        invalid={isInvalid}
                      />
                      {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                    </Field>
                  )
                }}
              </form.Field>

              {/* Ngày gửi */}
              <form.Field name="ngay_gui">
                {(field) => {
                  const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                  return (
                    <Field data-invalid={isInvalid}>
                      <FieldLabel htmlFor={field.name}>Ngày gửi</FieldLabel>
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

              {/* Số bản */}
              <form.Field name="so_ban">
                {(field) => {
                  const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                  return (
                    <Field data-invalid={isInvalid}>
                      <FieldLabel htmlFor={field.name}>Số bản</FieldLabel>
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

              {/* Link file */}
              <form.Field name="link_file">
                {(field) => {
                  const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                  return (
                    <Field data-invalid={isInvalid}>
                      <FieldLabel htmlFor={field.name}>File đính kèm</FieldLabel>
                      <Input
                        id={field.name}
                        name={field.name}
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

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Kính gửi */}
              <form.Field name="kinh_gui">
                {(field) => {
                  const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                  return (
                    <Field data-invalid={isInvalid}>
                      <FieldLabel htmlFor={field.name}>Kính gửi</FieldLabel>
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

              {/* Nơi nhận */}
              <form.Field name="noi_nhan">
                {(field) => {
                  const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                  return (
                    <Field data-invalid={isInvalid}>
                      <FieldLabel htmlFor={field.name}>Nơi nhận</FieldLabel>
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
            </div>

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
