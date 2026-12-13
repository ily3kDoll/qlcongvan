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
  CatalogRelationProvider,
  ConfidentialityRelationInput,
  DeliveryMethodRelationInput,
  DepartmentRelationInput,
  DocumentTypeRelationInput,
  PartnerRelationInput,
  PeopleRelationInput,
  RequirementRelationInput,
  UrgencyRelationInput
} from '@/components/catalog-relation-combobox'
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
  partner_id: doc?.partner_id ?? null,
  partner_name: doc?.partner_name ?? null,
  so_ky_hieu_goc: doc?.so_ky_hieu_goc ?? null,
  ngay_van_ban: doc?.ngay_van_ban ? toDateInputValue(doc.ngay_van_ban) : null,
  type_id: doc?.type_id ?? null,
  type_name: doc?.type_name ?? null,
  trich_yeu: doc?.trich_yeu ?? null,
  urgency_id: doc?.urgency_id ?? null,
  urgency_name: doc?.urgency_name ?? null,
  confidentiality_id: doc?.confidentiality_id ?? null,
  confidentiality_name: doc?.confidentiality_name ?? null,
  delivery_id: doc?.delivery_id ?? null,
  delivery_name: doc?.delivery_name ?? null,
  requirement_id: doc?.requirement_id ?? null,
  requirement_name: doc?.requirement_name ?? null,
  y_kien: doc?.y_kien ?? null,
  department_id: doc?.department_id ?? null,
  department_name: doc?.department_name ?? null,
  people_id: doc?.people_id ?? null,
  people_name: doc?.people_name ?? null,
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
            partner_id: payload.partner_id ?? null,
            partner_name: normalizeOptionalText(payload.partner_name),
            so_ky_hieu_goc: normalizeOptionalText(payload.so_ky_hieu_goc),
            type_id: payload.type_id ?? null,
            type_name: normalizeOptionalText(payload.type_name),
            trich_yeu: normalizeOptionalText(payload.trich_yeu),
            urgency_id: payload.urgency_id ?? null,
            urgency_name: normalizeOptionalText(payload.urgency_name),
            confidentiality_id: payload.confidentiality_id ?? null,
            confidentiality_name: normalizeOptionalText(payload.confidentiality_name),
            delivery_id: payload.delivery_id ?? null,
            delivery_name: normalizeOptionalText(payload.delivery_name),
            requirement_id: payload.requirement_id ?? null,
            requirement_name: normalizeOptionalText(payload.requirement_name),
            y_kien: normalizeOptionalText(payload.y_kien),
            department_id: payload.department_id ?? null,
            department_name: normalizeOptionalText(payload.department_name),
            people_id: payload.people_id ?? null,
            people_name: normalizeOptionalText(payload.people_name),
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
            Chỉnh sửa thông tin văn bản đến. Các danh mục nhập mới chưa có trong hệ thống sẽ tự động
            được tạo khi lưu.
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

                {/* Cơ quan gửi */}
                <form.Field name="partner_name">
                  {(field) => {
                    const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                    return (
                      <form.Subscribe selector={(state) => state.values.partner_id ?? null}>
                        {(partnerId) => (
                          <Field data-invalid={isInvalid}>
                            <FieldLabel htmlFor={field.name}>Cơ quan gửi</FieldLabel>
                            <PartnerRelationInput
                              id={field.name}
                              name={field.name}
                              aria-label="Cơ quan gửi"
                              value={{ id: partnerId, label: field.state.value ?? null }}
                              onValueChange={(next) => {
                                form.setFieldValue('partner_id', next.id)
                                field.handleChange(next.label)
                              }}
                              onBlur={field.handleBlur}
                              placeholder="Chọn hoặc nhập cơ quan gửi"
                              invalid={isInvalid}
                            />
                            {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                          </Field>
                        )}
                      </form.Subscribe>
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
                      <form.Subscribe selector={(state) => state.values.confidentiality_id ?? null}>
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

                {/* Hình thức nhận */}
                <form.Field name="delivery_name">
                  {(field) => {
                    const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                    return (
                      <form.Subscribe selector={(state) => state.values.delivery_id ?? null}>
                        {(deliveryId) => (
                          <Field data-invalid={isInvalid}>
                            <FieldLabel htmlFor={field.name}>Hình thức nhận</FieldLabel>
                            <DeliveryMethodRelationInput
                              id={field.name}
                              name={field.name}
                              aria-label="Hình thức nhận"
                              value={{ id: deliveryId, label: field.state.value ?? null }}
                              onValueChange={(next) => {
                                form.setFieldValue('delivery_id', next.id)
                                field.handleChange(next.label)
                              }}
                              onBlur={field.handleBlur}
                              placeholder="Chọn hoặc nhập hình thức"
                              invalid={isInvalid}
                            />
                            {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                          </Field>
                        )}
                      </form.Subscribe>
                    )
                  }}
                </form.Field>

                {/* Yêu cầu xử lý */}
                <form.Field name="requirement_name">
                  {(field) => {
                    const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                    return (
                      <form.Subscribe selector={(state) => state.values.requirement_id ?? null}>
                        {(requirementId) => (
                          <Field data-invalid={isInvalid}>
                            <FieldLabel htmlFor={field.name}>Yêu cầu xử lý</FieldLabel>
                            <RequirementRelationInput
                              id={field.name}
                              name={field.name}
                              aria-label="Yêu cầu xử lý"
                              value={{ id: requirementId, label: field.state.value ?? null }}
                              onValueChange={(next) => {
                                form.setFieldValue('requirement_id', next.id)
                                field.handleChange(next.label)
                              }}
                              onBlur={field.handleBlur}
                              placeholder="Chọn hoặc nhập yêu cầu"
                              invalid={isInvalid}
                            />
                            {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                          </Field>
                        )}
                      </form.Subscribe>
                    )
                  }}
                </form.Field>

                {/* Đơn vị chủ trì */}
                <form.Field name="department_name">
                  {(field) => {
                    const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                    return (
                      <form.Subscribe selector={(state) => state.values.department_id ?? null}>
                        {(departmentId) => (
                          <Field data-invalid={isInvalid}>
                            <FieldLabel htmlFor={field.name}>Đơn vị chủ trì</FieldLabel>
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

                {/* Người xử lý */}
                <form.Field name="people_name">
                  {(field) => {
                    const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                    return (
                      <form.Subscribe
                        selector={(state) => ({
                          peopleId: state.values.people_id ?? null,
                          departmentId: state.values.department_id ?? null
                        })}
                      >
                        {({ peopleId, departmentId }) => (
                          <Field data-invalid={isInvalid}>
                            <FieldLabel htmlFor={field.name}>Người xử lý</FieldLabel>
                            <PeopleRelationInput
                              id={field.name}
                              name={field.name}
                              aria-label="Người xử lý"
                              value={{ id: peopleId, label: field.state.value ?? null }}
                              preferredDepartmentId={departmentId}
                              onValueChange={(next) => {
                                form.setFieldValue('people_id', next.id)
                                field.handleChange(next.label)
                              }}
                              onBlur={field.handleBlur}
                              placeholder="Chọn hoặc nhập người xử lý"
                              invalid={isInvalid}
                            />
                            {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                          </Field>
                        )}
                      </form.Subscribe>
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
        </CatalogRelationProvider>
      </DialogContent>
    </Dialog>
  )
}
