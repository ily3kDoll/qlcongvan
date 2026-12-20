import { z } from 'zod'

const optionalDateString = z
  .string()
  .regex(/^(\d{4}-\d{2}-\d{2})?$/, 'Ngày phải đúng định dạng YYYY-MM-DD')
  .nullable()
  .optional()

const optionalPositiveId = z.number().int().positive().nullable().optional()

const optionalLabel = (
  maxLength: number,
  label: string
): z.ZodOptional<z.ZodNullable<z.ZodString>> =>
  z.string().max(maxLength, `${label} tối đa ${maxLength} ký tự`).nullable().optional()

export const incomingDocumentsSchema = z.object({
  so_den: z
    .number()
    .int({ message: 'Số đến phải là số nguyên' })
    .positive({ message: 'Số đến phải lớn hơn 0' })
    .nullable()
    .optional(),

  ngay_den: optionalDateString,

  partner_id: optionalPositiveId,
  partner_name: optionalLabel(200, 'Cơ quan gửi'),

  so_ky_hieu_goc: z.string().max(100, 'Số ký hiệu gốc tối đa 100 ký tự').nullable().optional(),
  ngay_van_ban: optionalDateString,

  type_id: optionalPositiveId,
  type_name: z.string().nullable().optional(),

  trich_yeu: z.string().nullable().optional(),

  urgency_id: optionalPositiveId,
  urgency_name: optionalLabel(50, 'Độ khẩn'),
  urgency_color: z.string().nullable().optional(),
  urgency_days: z.number().int().min(0).nullable().optional(),

  confidentiality_id: optionalPositiveId,
  confidentiality_name: optionalLabel(50, 'Độ mật'),

  delivery_id: optionalPositiveId,
  delivery_name: optionalLabel(50, 'Hình thức nhận'),

  requirement_id: optionalPositiveId,
  requirement_name: optionalLabel(200, 'Yêu cầu'),

  y_kien: z.string().nullable().optional(),

  department_id: optionalPositiveId,
  department_name: optionalLabel(150, 'Đơn vị chủ trì'),

  people_id: optionalPositiveId,
  people_name: optionalLabel(100, 'Người xử lý'),

  han_xu_ly: optionalDateString,
  ngay_hoan_thanh: optionalDateString,

  ghi_chu: z.string().nullable().optional(),

  created_at: z.string().nullable().optional()
})

export type IncomingDocumentsFormValues = z.infer<typeof incomingDocumentsSchema>
