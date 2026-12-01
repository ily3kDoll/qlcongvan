import { useEffect } from 'react'
import { useForm } from '@tanstack/react-form'
import { toast } from 'sonner'
import { OutgoingDocumentsData } from '@shared/type'
import { useUpdateOutgoingDocument } from '@/apis/outgoing-documents'
import { useUrgencyLevels } from '@/apis/urgency-levels'
import { useConfidentialityLevels } from '@/apis/confidentiality-levels'
import { useDeliveryMethods } from '@/apis/delivery-methods'
import { usePeople } from '@/apis/people'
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { OutgoingDocumentsFormValues, outgoingDocumentsSchema } from '@/schemas/outgoing-documents'
import { useDocumentTypes } from '@/apis/document-type'
import { useDepartments } from '@/apis/department'

interface OutgoingDocumentFormModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  document: OutgoingDocumentsData | null
}

const toDateInputValue = (value?: string | Date | null): string => {
  if (!value) return ''
  if (value instanceof Date) return value.toISOString().slice(0, 10)
  return String(value).slice(0, 10)
}

const mapDocToFormValues = (doc?: OutgoingDocumentsData | null): OutgoingDocumentsFormValues => ({
  so_di: doc?.so_di ?? 0,
  so_ky_hieu: doc?.so_ky_hieu ?? '',
  ngay_ban_hanh: toDateInputValue(doc?.ngay_ban_hanh),
  type_id: doc?.type_id ?? 0,
  trich_yeu: doc?.trich_yeu ?? '',
  department_id: doc?.department_id ?? null,
  nguoi_ky_id: doc?.nguoi_ky_id ?? null,
  urgency_id: doc?.urgency_id ?? null,
  confidentiality_id: doc?.confidentiality_id ?? null,
  link_file: doc?.link_file ?? '',
  noi_nhan: doc?.noi_nhan ?? '',
  kinh_gui: doc?.kinh_gui ?? '',
  delivery_id: doc?.delivery_id ?? null,
  ngay_gui: doc?.ngay_gui ? toDateInputValue(doc.ngay_gui) : null,
  so_ban: doc?.so_ban ?? null,
  ghi_chu: doc?.ghi_chu ?? ''
})

export function OutgoingDocumentFormModal({
  open,
  onOpenChange,
  document
}: OutgoingDocumentFormModalProps): React.JSX.Element {
  const updateMutation = useUpdateOutgoingDocument()

  const documentTypesQuery = useDocumentTypes({ page: 1, limit: 1000 })
  const urgencyLevelsQuery = useUrgencyLevels({ page: 1, limit: 1000 })
  const confidentialityLevelsQuery = useConfidentialityLevels({ page: 1, limit: 1000 })
  const deliveryMethodsQuery = useDeliveryMethods({ page: 1, limit: 1000 })
  const departmentsQuery = useDepartments({ page: 1, limit: 1000 })
  const peopleQuery = usePeople({ page: 1, limit: 1000 })

  const form = useForm({
    defaultValues: mapDocToFormValues(document),
    validators: { onChange: outgoingDocumentsSchema },
    onSubmit: async ({ value }) => {
      if (!document) return
      const documentId = document.id
      if (documentId === undefined) return
      try {
        const { created_at: _ignored, ...payload } = value
        await updateMutation.mutateAsync({
          id: documentId,
          data: {
            ...payload,
            link_file: payload.link_file?.trim() || null,
            noi_nhan: payload.noi_nhan?.trim() || null,
            kinh_gui: payload.kinh_gui?.trim() || null,
            ghi_chu: payload.ghi_chu?.trim() || null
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
            {document ? `Chi tiết văn bản đi #${document.so_di}` : 'Chi tiết văn bản đi'}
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
          className="space-y-4"
        >
          <FieldGroup>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {/* Số đi */}
              <form.Field name="so_di">
                {(field) => {
                  const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                  return (
                    <Field data-invalid={isInvalid}>
                      <FieldLabel htmlFor={field.name}>
                        Số đi <span className="text-destructive">*</span>
                      </FieldLabel>
                      <Input
                        id={field.name}
                        name={field.name}
                        type="number"
                        value={Number.isNaN(field.state.value) ? '' : field.state.value}
                        onBlur={field.handleBlur}
                        onChange={(event) =>
                          field.handleChange(
                            event.target.value === '' ? Number.NaN : Number(event.target.value)
                          )
                        }
                        aria-invalid={isInvalid}
                      />
                      {isInvalid && <FieldError errors={field.state.meta.errors} />}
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
                      <FieldLabel htmlFor={field.name}>
                        Số ký hiệu <span className="text-destructive">*</span>
                      </FieldLabel>
                      <Input
                        id={field.name}
                        name={field.name}
                        value={field.state.value ?? ''}
                        onBlur={field.handleBlur}
                        onChange={(event) => field.handleChange(event.target.value)}
                        aria-invalid={isInvalid}
                      />
                      {isInvalid && <FieldError errors={field.state.meta.errors} />}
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
                      <FieldLabel htmlFor={field.name}>
                        Ngày ban hành <span className="text-destructive">*</span>
                      </FieldLabel>
                      <Input
                        id={field.name}
                        name={field.name}
                        type="date"
                        value={field.state.value ?? ''}
                        onBlur={field.handleBlur}
                        onChange={(event) => field.handleChange(event.target.value)}
                        aria-invalid={isInvalid}
                      />
                      {isInvalid && <FieldError errors={field.state.meta.errors} />}
                    </Field>
                  )
                }}
              </form.Field>

              {/* Loại văn bản */}
              <form.Field name="type_id">
                {(field) => {
                  const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                  return (
                    <Field data-invalid={isInvalid}>
                      <FieldLabel>
                        Loại văn bản <span className="text-destructive">*</span>
                      </FieldLabel>
                      <Select
                        value={field.state.value > 0 ? String(field.state.value) : ''}
                        onValueChange={(val) => field.handleChange(Number(val))}
                      >
                        <SelectTrigger className="w-full" aria-invalid={isInvalid}>
                          <SelectValue placeholder="Chọn loại văn bản" />
                        </SelectTrigger>
                        <SelectContent>
                          {(documentTypesQuery.data?.data ?? []).map((item) => (
                            <SelectItem key={item.id} value={String(item.id)}>
                              {item.ten_loai}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {isInvalid && <FieldError errors={field.state.meta.errors} />}
                    </Field>
                  )
                }}
              </form.Field>

              {/* Đơn vị chủ trì */}
              <form.Field name="department_id">
                {(field) => {
                  const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                  return (
                    <Field data-invalid={isInvalid}>
                      <FieldLabel>Đơn vị chủ trì</FieldLabel>
                      <Select
                        value={field.state.value != null ? String(field.state.value) : 'none'}
                        onValueChange={(val) =>
                          field.handleChange(val === 'none' ? null : Number(val))
                        }
                      >
                        <SelectTrigger className="w-full" aria-invalid={isInvalid}>
                          <SelectValue placeholder="Chọn đơn vị" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">-- Không chọn --</SelectItem>
                          {(departmentsQuery.data?.data ?? []).map((item) => (
                            <SelectItem key={item.id} value={String(item.id)}>
                              {item.ten_don_vi}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {isInvalid && <FieldError errors={field.state.meta.errors} />}
                    </Field>
                  )
                }}
              </form.Field>

              {/* Người ký */}
              <form.Field name="nguoi_ky_id">
                {(field) => {
                  const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                  return (
                    <Field data-invalid={isInvalid}>
                      <FieldLabel>Người ký</FieldLabel>
                      <Select
                        value={field.state.value != null ? String(field.state.value) : 'none'}
                        onValueChange={(val) =>
                          field.handleChange(val === 'none' ? null : Number(val))
                        }
                      >
                        <SelectTrigger className="w-full" aria-invalid={isInvalid}>
                          <SelectValue placeholder="Chọn người ký" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">-- Không chọn --</SelectItem>
                          {(peopleQuery.data?.data ?? []).map((item) => (
                            <SelectItem key={item.id} value={String(item.id)}>
                              {item.ho_ten}
                              {item.chuc_vu ? ` (${item.chuc_vu})` : ''}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {isInvalid && <FieldError errors={field.state.meta.errors} />}
                    </Field>
                  )
                }}
              </form.Field>

              {/* Độ khẩn */}
              <form.Field name="urgency_id">
                {(field) => {
                  const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                  return (
                    <Field data-invalid={isInvalid}>
                      <FieldLabel>Độ khẩn</FieldLabel>
                      <Select
                        value={field.state.value != null ? String(field.state.value) : 'none'}
                        onValueChange={(val) =>
                          field.handleChange(val === 'none' ? null : Number(val))
                        }
                      >
                        <SelectTrigger className="w-full" aria-invalid={isInvalid}>
                          <SelectValue placeholder="Chọn độ khẩn" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">-- Không chọn --</SelectItem>
                          {(urgencyLevelsQuery.data?.data ?? []).map((item) => (
                            <SelectItem key={item.id} value={String(item.id)}>
                              {item.do_khan}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {isInvalid && <FieldError errors={field.state.meta.errors} />}
                    </Field>
                  )
                }}
              </form.Field>

              {/* Độ mật */}
              <form.Field name="confidentiality_id">
                {(field) => {
                  const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                  return (
                    <Field data-invalid={isInvalid}>
                      <FieldLabel>Độ mật</FieldLabel>
                      <Select
                        value={field.state.value != null ? String(field.state.value) : 'none'}
                        onValueChange={(val) =>
                          field.handleChange(val === 'none' ? null : Number(val))
                        }
                      >
                        <SelectTrigger className="w-full" aria-invalid={isInvalid}>
                          <SelectValue placeholder="Chọn độ mật" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">-- Không chọn --</SelectItem>
                          {(confidentialityLevelsQuery.data?.data ?? []).map((item) => (
                            <SelectItem key={item.id} value={String(item.id)}>
                              {item.do_mat}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {isInvalid && <FieldError errors={field.state.meta.errors} />}
                    </Field>
                  )
                }}
              </form.Field>

              {/* Hình thức gửi */}
              <form.Field name="delivery_id">
                {(field) => {
                  const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                  return (
                    <Field data-invalid={isInvalid}>
                      <FieldLabel>Hình thức gửi</FieldLabel>
                      <Select
                        value={field.state.value != null ? String(field.state.value) : 'none'}
                        onValueChange={(val) =>
                          field.handleChange(val === 'none' ? null : Number(val))
                        }
                      >
                        <SelectTrigger className="w-full" aria-invalid={isInvalid}>
                          <SelectValue placeholder="Chọn hình thức" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">-- Không chọn --</SelectItem>
                          {(deliveryMethodsQuery.data?.data ?? []).map((item) => (
                            <SelectItem key={item.id} value={String(item.id)}>
                              {item.hinh_thuc}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {isInvalid && <FieldError errors={field.state.meta.errors} />}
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
                      {isInvalid && <FieldError errors={field.state.meta.errors} />}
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
                        value={field.state.value ?? ''}
                        onBlur={field.handleBlur}
                        onChange={(event) => {
                          const val = event.target.value
                          field.handleChange(val === '' ? null : Number(val))
                        }}
                        aria-invalid={isInvalid}
                      />
                      {isInvalid && <FieldError errors={field.state.meta.errors} />}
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
                      <FieldLabel htmlFor={field.name}>Link tệp đính kèm</FieldLabel>
                      <Input
                        id={field.name}
                        name={field.name}
                        placeholder="https://..."
                        value={field.state.value ?? ''}
                        onBlur={field.handleBlur}
                        onChange={(event) => field.handleChange(event.target.value)}
                        aria-invalid={isInvalid}
                      />
                      {isInvalid && <FieldError errors={field.state.meta.errors} />}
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
                    <FieldLabel htmlFor={field.name}>
                      Trích yếu <span className="text-destructive">*</span>
                    </FieldLabel>
                    <Textarea
                      id={field.name}
                      name={field.name}
                      rows={3}
                      value={field.state.value ?? ''}
                      onBlur={field.handleBlur}
                      onChange={(event) => field.handleChange(event.target.value)}
                      aria-invalid={isInvalid}
                    />
                    {isInvalid && <FieldError errors={field.state.meta.errors} />}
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
                        onChange={(event) => field.handleChange(event.target.value)}
                        aria-invalid={isInvalid}
                      />
                      {isInvalid && <FieldError errors={field.state.meta.errors} />}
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
                        onChange={(event) => field.handleChange(event.target.value)}
                        aria-invalid={isInvalid}
                      />
                      {isInvalid && <FieldError errors={field.state.meta.errors} />}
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
                      onChange={(event) => field.handleChange(event.target.value)}
                      aria-invalid={isInvalid}
                    />
                    {isInvalid && <FieldError errors={field.state.meta.errors} />}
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
                  {isSubmitting || updateMutation.isPending ? 'Đang xử lý...' : 'Lưu thay đổi'}
                </Button>
              )}
            </form.Subscribe>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
