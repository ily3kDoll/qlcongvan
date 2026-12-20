import { useEffect } from 'react'
import type { JSX } from 'react'
import { useForm } from '@tanstack/react-form'
import { RotateCcw } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { UrgencyLevelsFormValues, urgencyLevelsSchema } from '@/schemas/urgency-levels'
import {
  getUrgencyColorByDays,
  hexToRgba,
  isValidHexColor,
  resolveUrgencyColor
} from '@shared/urgency-color'

const PRESET_COLORS = [
  { label: 'Đỏ đậm (0 ngày)', hex: '#dc2626' },
  { label: 'Cam đỏ (2–3 ngày)', hex: '#ea580c' },
  { label: 'Vàng cam (5–7 ngày)', hex: '#ca8a04' },
  { label: 'Xanh lá (14+ ngày)', hex: '#16a34a' },
  { label: 'Xanh dương', hex: '#2563eb' },
  { label: 'Xám trung tính', hex: '#64748b' }
] as const

interface UrgencyLevelsFormModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: string
  submitText: string
  initialValues?: UrgencyLevelsFormValues
  onSubmit: (values: UrgencyLevelsFormValues) => void
}

export function UrgencyLevelsFormModal({
  open,
  onOpenChange,
  title,
  description,
  submitText,
  initialValues,
  onSubmit
}: UrgencyLevelsFormModalProps): JSX.Element {
  const form = useForm({
    defaultValues: {
      do_khan: initialValues?.do_khan ?? '',
      so_ngay_xu_ly: initialValues?.so_ngay_xu_ly ?? 0,
      mau_sac:
        resolveUrgencyColor(initialValues?.mau_sac, initialValues?.so_ngay_xu_ly ?? 0) ??
        getUrgencyColorByDays(0)
    } as UrgencyLevelsFormValues,
    validators: {
      onChange: urgencyLevelsSchema
    },
    onSubmit: async ({ value }) => {
      const finalColor = isValidHexColor(value.mau_sac)
        ? value.mau_sac.trim().toLowerCase()
        : getUrgencyColorByDays(value.so_ngay_xu_ly)
      onSubmit({
        ...value,
        mau_sac: finalColor
      })
      onOpenChange(false)
    }
  })

  useEffect(() => {
    if (!open) return
    const initialDays = initialValues?.so_ngay_xu_ly ?? 0
    const autoColor = getUrgencyColorByDays(initialDays)
    const resolvedInitialColor =
      resolveUrgencyColor(initialValues?.mau_sac, initialDays) ?? autoColor
    form.setFieldValue('do_khan', initialValues?.do_khan ?? '')
    form.setFieldValue('so_ngay_xu_ly', initialDays)
    form.setFieldValue('mau_sac', resolvedInitialColor)
  }, [initialValues, open, form])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[440px]">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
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
            <form.Field name="do_khan">
              {(field) => {
                const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                return (
                  <Field data-invalid={isInvalid}>
                    <FieldLabel htmlFor={field.name}>Độ khẩn</FieldLabel>
                    <Input
                      id={field.name}
                      name={field.name}
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(event) => field.handleChange(event.target.value)}
                      aria-invalid={isInvalid}
                      placeholder="Ví dụ: Hỏa tốc, Khẩn, Thường"
                      maxLength={50}
                      autoComplete="off"
                    />
                    <FieldDescription>Nhập tên mức độ khẩn, tối đa 50 ký tự.</FieldDescription>
                    {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                  </Field>
                )
              }}
            </form.Field>

            <form.Field name="so_ngay_xu_ly">
              {(field) => {
                const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                return (
                  <Field data-invalid={isInvalid}>
                    <FieldLabel htmlFor={field.name}>Số ngày xử lý</FieldLabel>
                    <Input
                      id={field.name}
                      name={field.name}
                      type="number"
                      min={0}
                      max={32767}
                      step={1}
                      value={Number.isNaN(field.state.value) ? '' : field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(event) => {
                        const prevDays = field.state.value
                        const prevAutoHex = getUrgencyColorByDays(prevDays).toLowerCase()
                        const currentColor = (form.getFieldValue('mau_sac') ?? '')
                          .trim()
                          .toLowerCase()
                        const wasFollowingAuto = !currentColor || currentColor === prevAutoHex

                        const nextDays =
                          event.target.value === '' ? Number.NaN : Number(event.target.value)
                        field.handleChange(nextDays)
                        if (wasFollowingAuto && !Number.isNaN(nextDays) && nextDays >= 0) {
                          form.setFieldValue('mau_sac', getUrgencyColorByDays(nextDays))
                        }
                      }}
                      aria-invalid={isInvalid}
                    />
                    <FieldDescription>
                      Số ngày càng ngắn màu gợi ý càng đỏ (0 ngày = đỏ đậm, ≥ 14 ngày = xanh lá).
                    </FieldDescription>
                    {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                  </Field>
                )
              }}
            </form.Field>

            <form.Field name="mau_sac">
              {(field) => {
                const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid
                const currentHex = field.state.value ?? ''
                const pickerColor = isValidHexColor(currentHex) ? currentHex : '#dc2626'

                return (
                  <form.Subscribe
                    selector={(state) => ({
                      doKhan: state.values.do_khan,
                      soNgay: state.values.so_ngay_xu_ly
                    })}
                  >
                    {({ doKhan, soNgay }) => {
                      const autoHex = getUrgencyColorByDays(soNgay)
                      const isCustomColor =
                        isValidHexColor(currentHex) &&
                        currentHex.trim().toLowerCase() !== autoHex.toLowerCase()
                      return (
                        <Field data-invalid={isInvalid}>
                          <div className="flex items-center justify-between gap-2">
                            <FieldLabel htmlFor={field.name}>Màu hiển thị</FieldLabel>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="h-6 px-2 text-xs text-muted-foreground"
                              onClick={() => field.handleChange(autoHex)}
                            >
                              <RotateCcw data-icon="inline-start" aria-hidden="true" />
                              Tự động theo ngày
                            </Button>
                          </div>

                          <div className="flex items-center gap-2">
                            <input
                              type="color"
                              aria-label="Chọn màu độ khẩn"
                              value={pickerColor}
                              onChange={(event) =>
                                field.handleChange(event.target.value.toLowerCase())
                              }
                              className="size-8 shrink-0 cursor-pointer rounded-md border border-input bg-transparent p-0.5"
                            />
                            <Input
                              id={field.name}
                              name={field.name}
                              value={currentHex}
                              onBlur={field.handleBlur}
                              onChange={(event) => field.handleChange(event.target.value.trim())}
                              placeholder="#dc2626"
                              maxLength={7}
                              aria-invalid={isInvalid}
                              className="font-mono uppercase"
                            />
                            <Badge
                              variant="outline"
                              className="shrink-0 gap-1.5 whitespace-nowrap"
                              style={{
                                backgroundColor: hexToRgba(pickerColor, 0.12),
                                borderColor: hexToRgba(pickerColor, 0.45),
                                color: pickerColor
                              }}
                            >
                              <span
                                className="size-2 rounded-full"
                                style={{ backgroundColor: pickerColor }}
                                aria-hidden="true"
                              />
                              {doKhan?.trim() || 'Xem trước'}
                            </Badge>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 pt-1">
                            {PRESET_COLORS.map((preset) => (
                              <button
                                key={preset.hex}
                                type="button"
                                title={preset.label}
                                aria-label={preset.label}
                                onClick={() => field.handleChange(preset.hex)}
                                className="size-5 rounded-full border border-border transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-ring"
                                style={{ backgroundColor: preset.hex }}
                              />
                            ))}
                          </div>

                          <FieldDescription>
                            {isCustomColor
                              ? 'Đang dùng màu tùy chỉnh. Bấm "Tự động theo ngày" để khôi phục theo thang màu.'
                              : `Đang tự động khớp theo ${Number.isNaN(soNgay) ? 0 : soNgay} ngày xử lý.`}
                          </FieldDescription>
                          {isInvalid ? <FieldError errors={field.state.meta.errors} /> : null}
                        </Field>
                      )
                    }}
                  </form.Subscribe>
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
                <Button type="submit" disabled={!canSubmit || isSubmitting}>
                  {isSubmitting ? 'Đang xử lý…' : submitText}
                </Button>
              )}
            </form.Subscribe>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
