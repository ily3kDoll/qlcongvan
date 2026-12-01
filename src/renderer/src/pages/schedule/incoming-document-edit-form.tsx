import { useEffect } from 'react'
import { useForm } from '@tanstack/react-form'
import { toast } from 'sonner'
import { IncomingDocumentsData } from '@shared/type'
import { useUpdateIncomingDocument } from '@/apis/incoming-documents'
import { usePartners } from '@/apis/partners'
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
import { IncomingDocumentsFormValues, incomingDocumentsSchema } from '@/schemas/incoming-documents'
import { useRequirements } from '@/apis/requirement'
import { useDepartments } from '@/apis/department'
import { useDocumentTypes } from '@/apis/document-type'

interface IncomingDocumentFormModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  document: IncomingDocumentsData | null
}

const toDateInputValue = (value?: string | Date | null): string => {
  if (!value) return ''
  if (value instanceof Date) return value.toISOString().slice(0, 10)
  return String(value).slice(0, 10)
}

const mapDocToFormValues = (doc?: IncomingDocumentsData | null): IncomingDocumentsFormValues => ({
  so_den: doc?.so_den ?? 0,
  ngay_den: toDateInputValue(doc?.ngay_den),
  partner_id: doc?.partner_id ?? null,
  so_ky_hieu_goc: doc?.so_ky_hieu_goc ?? '',
  ngay_van_ban: doc?.ngay_van_ban ? toDateInputValue(doc.ngay_van_ban) : null,
  type_id: doc?.type_id ?? null,
  trich_yeu: doc?.trich_yeu ?? '',
  urgency_id: doc?.urgency_id ?? null,
  confidentiality_id: doc?.confidentiality_id ?? null,
  delivery_id: doc?.delivery_id ?? null,
  requirement_id: doc?.requirement_id ?? null,
  y_kien: doc?.y_kien ?? '',
  department_id: doc?.department_id ?? null,
  people_id: doc?.people_id ?? null,
  han_xu_ly: doc?.han_xu_ly ? toDateInputValue(doc.han_xu_ly) : null,
  ngay_hoan_thanh: doc?.ngay_hoan_thanh ? toDateInputValue(doc.ngay_hoan_thanh) : null,
  ghi_chu: doc?.ghi_chu ?? ''
})

export function IncomingDocumentFormModal({
  open,
  onOpenChange,
  document
}: IncomingDocumentFormModalProps): React.JSX.Element {
  const updateMutation = useUpdateIncomingDocument()

  const partnersQuery = usePartners({ page: 1, limit: 1000 })
  const requirementsQuery = useRequirements({ page: 1, limit: 1000 })
  const departmentsQuery = useDepartments({ page: 1, limit: 1000 })
  const documentTypesQuery = useDocumentTypes({ page: 1, limit: 1000 })
  const urgencyLevelsQuery = useUrgencyLevels({ page: 1, limit: 1000 })
  const confidentialityLevelsQuery = useConfidentialityLevels({ page: 1, limit: 1000 })
  const deliveryMethodsQuery = useDeliveryMethods({ page: 1, limit: 1000 })
  const peopleQuery = usePeople({ page: 1, limit: 1000 })

  const form = useForm({
    defaultValues: mapDocToFormValues(document),
    validators: { onChange: incomingDocumentsSchema },
    onSubmit: async ({ value }) => {
      if (!document || document.id == null) return
      try {
        const { created_at: _ignored, ...payload } = value
        await updateMutation.mutateAsync({
          id: document.id,
          data: {
            ...payload,
            so_ky_hieu_goc: payload.so_ky_hieu_goc?.trim() || null,
            y_kien: payload.y_kien?.trim() || null,
            ghi_chu: payload.ghi_chu?.trim() || null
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
            {document ? `Chi tiết văn bản đến #${document.so_den}` : 'Chi tiết văn bản đến'}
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
          className="space-y-4"
        >
          <FieldGroup>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {/* Số đến */}
              <form.Field name="so_den">
                {(field) => {
                  const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                  return (
                    <Field data-invalid={isInvalid}>
                      <FieldLabel htmlFor={field.name}>
                        Số đến <span className="text-destructive">*</span>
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

              {/* Ngày đến */}
              <form.Field name="ngay_den">
                {(field) => {
                  const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                  return (
                    <Field data-invalid={isInvalid}>
                      <FieldLabel htmlFor={field.name}>
                        Ngày đến <span className="text-destructive">*</span>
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
                      {isInvalid && <FieldError errors={field.state.meta.errors} />}
                    </Field>
                  )
                }}
              </form.Field>

              {/* Cơ quan ban hành */}
              <form.Field name="partner_id">
                {(field) => {
                  const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                  return (
                    <Field data-invalid={isInvalid}>
                      <FieldLabel>Cơ quan ban hành</FieldLabel>
                      <Select
                        value={field.state.value != null ? String(field.state.value) : 'none'}
                        onValueChange={(val) =>
                          field.handleChange(val === 'none' ? null : Number(val))
                        }
                      >
                        <SelectTrigger className="w-full" aria-invalid={isInvalid}>
                          <SelectValue placeholder="Chọn cơ quan ban hành" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">-- Không chọn --</SelectItem>
                          {(partnersQuery.data?.data ?? []).map((item) => (
                            <SelectItem key={item.id} value={String(item.id)}>
                              {item.ten}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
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
                      <FieldLabel>Loại văn bản</FieldLabel>
                      <Select
                        value={field.state.value != null ? String(field.state.value) : 'none'}
                        onValueChange={(val) =>
                          field.handleChange(val === 'none' ? null : Number(val))
                        }
                      >
                        <SelectTrigger className="w-full" aria-invalid={isInvalid}>
                          <SelectValue placeholder="Chọn loại văn bản" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">-- Không chọn --</SelectItem>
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

              {/* Hình thức nhận */}
              <form.Field name="delivery_id">
                {(field) => {
                  const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                  return (
                    <Field data-invalid={isInvalid}>
                      <FieldLabel>Hình thức nhận</FieldLabel>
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

              {/* Yêu cầu xử lý */}
              <form.Field name="requirement_id">
                {(field) => {
                  const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                  return (
                    <Field data-invalid={isInvalid}>
                      <FieldLabel>Yêu cầu xử lý</FieldLabel>
                      <Select
                        value={field.state.value != null ? String(field.state.value) : 'none'}
                        onValueChange={(val) =>
                          field.handleChange(val === 'none' ? null : Number(val))
                        }
                      >
                        <SelectTrigger className="w-full" aria-invalid={isInvalid}>
                          <SelectValue placeholder="Chọn yêu cầu" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">-- Không chọn --</SelectItem>
                          {(requirementsQuery.data?.data ?? []).map((item) => (
                            <SelectItem key={item.id} value={String(item.id)}>
                              {item.ten}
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

              {/* Người xử lý */}
              <form.Field name="people_id">
                {(field) => {
                  const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                  return (
                    <Field data-invalid={isInvalid}>
                      <FieldLabel>Người xử lý</FieldLabel>
                      <Select
                        value={field.state.value != null ? String(field.state.value) : 'none'}
                        onValueChange={(val) =>
                          field.handleChange(val === 'none' ? null : Number(val))
                        }
                      >
                        <SelectTrigger className="w-full" aria-invalid={isInvalid}>
                          <SelectValue placeholder="Chọn người xử lý" />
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
                      {isInvalid && <FieldError errors={field.state.meta.errors} />}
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
                      onChange={(event) => field.handleChange(event.target.value)}
                      aria-invalid={isInvalid}
                    />
                    {isInvalid && <FieldError errors={field.state.meta.errors} />}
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
