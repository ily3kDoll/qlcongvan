import { useEffect, useState } from 'react'
import { useForm } from '@tanstack/react-form'
import { Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { OutgoingDocumentsData } from '@shared/type'
import { useDeleteOutgoingDocument, useUpdateOutgoingDocument } from '@/apis/outgoing-documents'
import { DeleteAlertModal } from '@/components/ui/delete-alert-modal'
import { formatOutgoingDocumentDeleteSummary } from '@/pages/expertise/outgoing-documents/outgoing-documents-utils'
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
  CatalogRelationProvider,
  ConfidentialityRelationInput,
  DeliveryMethodRelationInput,
  DepartmentRelationInput,
  DocumentTypeRelationInput,
  SignerRelationInput,
  UrgencyRelationInput
} from '@/components/catalog-relation-combobox'
import { OutgoingDocumentsFormValues, outgoingDocumentsSchema } from '@/schemas/outgoing-documents'
import { toDateInputValue } from '@/lib/date'
import { resolveUrgencyColor } from '@shared/urgency-color'

interface OutgoingDocumentFormModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  document: OutgoingDocumentsData | null
}

const mapDocToFormValues = (doc?: OutgoingDocumentsData | null): OutgoingDocumentsFormValues => ({
  so_di: doc?.so_di ?? null,
  so_ky_hieu: doc?.so_ky_hieu ?? null,
  ngay_ban_hanh: doc?.ngay_ban_hanh ? toDateInputValue(doc.ngay_ban_hanh) : null,
  type_id: doc?.type_id ?? null,
  type_name: doc?.type_name ?? null,
  trich_yeu: doc?.trich_yeu ?? null,
  department_id: doc?.department_id ?? null,
  department_name: doc?.department_name ?? null,
  nguoi_ky_id: doc?.nguoi_ky_id ?? null,
  signer_name: doc?.signer_name ?? null,
  urgency_id: doc?.urgency_id ?? null,
  urgency_name: doc?.urgency_name ?? null,
  confidentiality_id: doc?.confidentiality_id ?? null,
  confidentiality_name: doc?.confidentiality_name ?? null,
  link_file: doc?.link_file ?? null,
  noi_nhan: doc?.noi_nhan ?? null,
  kinh_gui: doc?.kinh_gui ?? null,
  delivery_id: doc?.delivery_id ?? null,
  delivery_name: doc?.delivery_name ?? null,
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
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const updateMutation = useUpdateOutgoingDocument()
  const deleteMutation = useDeleteOutgoingDocument()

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
            type_id: payload.type_id ?? null,
            type_name: normalizeOptionalText(payload.type_name),
            trich_yeu: normalizeOptionalText(payload.trich_yeu),
            department_id: payload.department_id ?? null,
            department_name: normalizeOptionalText(payload.department_name),
            nguoi_ky_id: payload.nguoi_ky_id ?? null,
            signer_name: normalizeOptionalText(payload.signer_name),
            urgency_id: payload.urgency_id ?? null,
            urgency_name: normalizeOptionalText(payload.urgency_name),
            confidentiality_id: payload.confidentiality_id ?? null,
            confidentiality_name: normalizeOptionalText(payload.confidentiality_name),
            delivery_id: payload.delivery_id ?? null,
            delivery_name: normalizeOptionalText(payload.delivery_name),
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

  const handleDialogOpenChange = (nextOpen: boolean): void => {
    if (!nextOpen && (isDeleteOpen || deleteMutation.isPending)) return
    if (!nextOpen) setIsDeleteOpen(false)
    onOpenChange(nextOpen)
  }

  const handleConfirmDelete = async (): Promise<void> => {
    if (!document || document.id === undefined) return
    try {
      const result = await deleteMutation.mutateAsync(document.id)
      if (!result.success) {
        toast.error('Không tìm thấy văn bản đi để xóa.')
        setIsDeleteOpen(false)
        return
      }
      toast.success('Đã xóa văn bản đi')
      setIsDeleteOpen(false)
      onOpenChange(false)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Xóa văn bản đi thất bại')
    }
  }

  return (
    <>
      <Dialog open={open} onOpenChange={handleDialogOpenChange}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>
              {document
                ? `Chi tiết văn bản đi${document.so_di != null ? ` #${document.so_di}` : ''}`
                : 'Chi tiết văn bản đi'}
            </DialogTitle>
            <DialogDescription>
              Chỉnh sửa thông tin văn bản đi. Các danh mục nhập mới chưa có trong hệ thống sẽ tự
              động được tạo khi lưu.
            </DialogDescription>
          </DialogHeader>

          <CatalogRelationProvider>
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
                              field.handleChange(
                                event.target.value === '' ? null : event.target.value
                              )
                            }
                            aria-invalid={isInvalid}
                          />
                          {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                        </Field>
                      )
                    }}
                  </form.Field>

                  {/* Loại văn bản */}
                  <form.Field name="type_name">
                    {(field) => {
                      const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                      return (
                        <form.Subscribe selector={(state) => state.values.type_id ?? null}>
                          {(typeId) => (
                            <Field data-invalid={isInvalid}>
                              <FieldLabel htmlFor={field.name}>Loại văn bản</FieldLabel>
                              <DocumentTypeRelationInput
                                id={field.name}
                                name={field.name}
                                aria-label="Loại văn bản"
                                value={{ id: typeId, label: field.state.value ?? null }}
                                onValueChange={(next) => {
                                  form.setFieldValue('type_id', next.id)
                                  field.handleChange(next.label)
                                }}
                                onBlur={field.handleBlur}
                                placeholder="Chọn hoặc nhập loại văn bản"
                                invalid={isInvalid}
                              />
                              {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                            </Field>
                          )}
                        </form.Subscribe>
                      )
                    }}
                  </form.Field>

                  {/* Đơn vị soạn thảo / chủ trì */}
                  <form.Field name="department_name">
                    {(field) => {
                      const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                      return (
                        <form.Subscribe selector={(state) => state.values.department_id ?? null}>
                          {(departmentId) => (
                            <Field data-invalid={isInvalid}>
                              <FieldLabel htmlFor={field.name}>
                                Đơn vị soạn thảo / chủ trì
                              </FieldLabel>
                              <DepartmentRelationInput
                                id={field.name}
                                name={field.name}
                                aria-label="Đơn vị chủ trì"
                                value={{ id: departmentId, label: field.state.value ?? null }}
                                onValueChange={(next) => {
                                  form.setFieldValue('department_id', next.id)
                                  field.handleChange(next.label)
                                }}
                                onBlur={field.handleBlur}
                                placeholder="Chọn hoặc nhập đơn vị"
                                invalid={isInvalid}
                              />
                              {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                            </Field>
                          )}
                        </form.Subscribe>
                      )
                    }}
                  </form.Field>

                  {/* Người ký */}
                  <form.Field name="signer_name">
                    {(field) => {
                      const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                      return (
                        <form.Subscribe
                          selector={(state) => ({
                            signerId: state.values.nguoi_ky_id ?? null,
                            departmentId: state.values.department_id ?? null
                          })}
                        >
                          {({ signerId, departmentId }) => (
                            <Field data-invalid={isInvalid}>
                              <FieldLabel htmlFor={field.name}>Người ký</FieldLabel>
                              <SignerRelationInput
                                id={field.name}
                                name={field.name}
                                aria-label="Người ký"
                                value={{ id: signerId, label: field.state.value ?? null }}
                                preferredDepartmentId={departmentId}
                                onValueChange={(next) => {
                                  form.setFieldValue('nguoi_ky_id', next.id)
                                  field.handleChange(next.label)
                                }}
                                onBlur={field.handleBlur}
                                placeholder="Chọn hoặc nhập người ký"
                                invalid={isInvalid}
                              />
                              {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                            </Field>
                          )}
                        </form.Subscribe>
                      )
                    }}
                  </form.Field>

                  {/* Độ khẩn */}
                  <form.Field name="urgency_name">
                    {(field) => {
                      const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                      return (
                        <form.Subscribe selector={(state) => state.values.urgency_id ?? null}>
                          {(urgencyId) => (
                            <Field data-invalid={isInvalid}>
                              <FieldLabel htmlFor={field.name}>Độ khẩn</FieldLabel>
                              <UrgencyRelationInput
                                id={field.name}
                                name={field.name}
                                aria-label="Độ khẩn"
                                value={{ id: urgencyId, label: field.state.value ?? null }}
                                accentColor={resolveUrgencyColor(
                                  document?.urgency_color,
                                  document?.urgency_days
                                )}
                                onValueChange={(next) => {
                                  form.setFieldValue('urgency_id', next.id)
                                  field.handleChange(next.label)
                                }}
                                onBlur={field.handleBlur}
                                placeholder="Chọn hoặc nhập độ khẩn"
                                invalid={isInvalid}
                              />
                              {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                            </Field>
                          )}
                        </form.Subscribe>
                      )
                    }}
                  </form.Field>

                  {/* Độ mật */}
                  <form.Field name="confidentiality_name">
                    {(field) => {
                      const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                      return (
                        <form.Subscribe
                          selector={(state) => state.values.confidentiality_id ?? null}
                        >
                          {(confidentialityId) => (
                            <Field data-invalid={isInvalid}>
                              <FieldLabel htmlFor={field.name}>Độ mật</FieldLabel>
                              <ConfidentialityRelationInput
                                id={field.name}
                                name={field.name}
                                aria-label="Độ mật"
                                value={{ id: confidentialityId, label: field.state.value ?? null }}
                                onValueChange={(next) => {
                                  form.setFieldValue('confidentiality_id', next.id)
                                  field.handleChange(next.label)
                                }}
                                onBlur={field.handleBlur}
                                placeholder="Chọn hoặc nhập độ mật"
                                invalid={isInvalid}
                              />
                              {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                            </Field>
                          )}
                        </form.Subscribe>
                      )
                    }}
                  </form.Field>

                  {/* Phương thức gửi */}
                  <form.Field name="delivery_name">
                    {(field) => {
                      const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                      return (
                        <form.Subscribe selector={(state) => state.values.delivery_id ?? null}>
                          {(deliveryId) => (
                            <Field data-invalid={isInvalid}>
                              <FieldLabel htmlFor={field.name}>Phương thức gửi</FieldLabel>
                              <DeliveryMethodRelationInput
                                id={field.name}
                                name={field.name}
                                aria-label="Phương thức gửi"
                                value={{ id: deliveryId, label: field.state.value ?? null }}
                                onValueChange={(next) => {
                                  form.setFieldValue('delivery_id', next.id)
                                  field.handleChange(next.label)
                                }}
                                onBlur={field.handleBlur}
                                placeholder="Chọn hoặc nhập phương thức"
                                invalid={isInvalid}
                              />
                              {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                            </Field>
                          )}
                        </form.Subscribe>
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
                              field.handleChange(
                                event.target.value === '' ? null : event.target.value
                              )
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

              <DialogFooter className="pt-4 sm:justify-between">
                <Button
                  type="button"
                  variant="destructive"
                  onClick={() => setIsDeleteOpen(true)}
                  disabled={
                    !document ||
                    document.id === undefined ||
                    updateMutation.isPending ||
                    deleteMutation.isPending
                  }
                >
                  <Trash2 data-icon="inline-start" aria-hidden="true" />
                  Xóa văn bản
                </Button>
                <div className="flex flex-col-reverse gap-2 sm:flex-row">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleDialogOpenChange(false)}
                    disabled={deleteMutation.isPending}
                  >
                    Hủy
                  </Button>
                  <form.Subscribe selector={(state) => [state.canSubmit, state.isSubmitting]}>
                    {([canSubmit, isSubmitting]) => (
                      <Button
                        type="submit"
                        disabled={
                          !canSubmit ||
                          isSubmitting ||
                          updateMutation.isPending ||
                          deleteMutation.isPending
                        }
                      >
                        {isSubmitting || updateMutation.isPending ? 'Đang xử lý…' : 'Lưu thay đổi'}
                      </Button>
                    )}
                  </form.Subscribe>
                </div>
              </DialogFooter>
            </form>
          </CatalogRelationProvider>
        </DialogContent>
      </Dialog>

      <DeleteAlertModal
        isOpen={open && isDeleteOpen && document?.id !== undefined}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={() => void handleConfirmDelete()}
        loading={deleteMutation.isPending}
        confirmDelaySeconds={5}
        title="Xóa công văn đi này?"
        description={
          <>
            Bạn có chắc chắn muốn xóa công văn đi{' '}
            <span className="font-semibold text-foreground">
              {formatOutgoingDocumentDeleteSummary(document)}
            </span>
            ? Hành động này không thể hoàn tác và dữ liệu sẽ bị xóa vĩnh viễn.
          </>
        }
      />
    </>
  )
}
