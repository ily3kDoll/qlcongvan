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

export const outgoingDocumentsSchema = z.object({
  so_di: z
    .number()
    .int({ message: 'Số đi phải là số nguyên' })
    .positive({ message: 'Số đi phải lớn hơn 0' })
    .nullable()
    .optional(),

  so_ky_hieu: z.string().max(100, 'Số ký hiệu tối đa 100 ký tự').nullable().optional(),

  ngay_ban_hanh: optionalDateString,

  type_id: optionalPositiveId,
  type_name: z.string().nullable().optional(),

  trich_yeu: z.string().nullable().optional(),

  department_id: optionalPositiveId,
  department_name: optionalLabel(150, 'Đơn vị soạn thảo'),

  nguoi_ky_id: optionalPositiveId,
  signer_name: optionalLabel(100, 'Người ký'),

  urgency_id: optionalPositiveId,
  urgency_name: optionalLabel(50, 'Độ khẩn'),
  urgency_color: z.string().nullable().optional(),
  urgency_days: z.number().int().min(0).nullable().optional(),

  confidentiality_id: optionalPositiveId,
  confidentiality_name: optionalLabel(50, 'Độ mật'),

  link_file: z.string().nullable().optional(),

  noi_nhan: z.string().nullable().optional(),
  kinh_gui: z.string().nullable().optional(),

  delivery_id: optionalPositiveId,
  delivery_name: optionalLabel(50, 'Phương thức gửi'),

  ngay_gui: optionalDateString,
  so_ban: z
    .number()
    .int({ message: 'Số bản phải là số nguyên' })
    .positive({ message: 'Số bản phải lớn hơn 0' })
    .nullable()
    .optional(),
  ghi_chu: z.string().nullable().optional(),

  created_at: z.string().nullable().optional()
})

export type OutgoingDocumentsFormValues = z.infer<typeof outgoingDocumentsSchema>
