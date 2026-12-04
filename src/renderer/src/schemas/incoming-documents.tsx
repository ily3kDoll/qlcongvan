import { z } from 'zod'

const optionalDateString = z
  .string()
  .regex(/^(\d{4}-\d{2}-\d{2})?$/, 'Ngày phải đúng định dạng YYYY-MM-DD')
  .nullable()
  .optional()

export const incomingDocumentsSchema = z.object({
  so_den: z
    .number()
    .int({ message: 'Số đến phải là số nguyên' })
    .positive({ message: 'Số đến phải lớn hơn 0' })
    .nullable()
    .optional(),

  ngay_den: optionalDateString,

  co_quan_gui: z.string().nullable().optional(),
  so_ky_hieu_goc: z.string().max(100, 'Số ký hiệu gốc tối đa 100 ký tự').nullable().optional(),
  ngay_van_ban: optionalDateString,
  loai_van_ban: z.string().nullable().optional(),
  trich_yeu: z.string().nullable().optional(),

  do_khan: z.string().nullable().optional(),
  do_mat: z.string().nullable().optional(),
  hinh_thuc_nhan: z.string().nullable().optional(),

  yeu_cau: z.string().nullable().optional(),
  y_kien: z.string().nullable().optional(),
  don_vi_chu_tri: z.string().nullable().optional(),
  nguoi_xu_ly: z.string().nullable().optional(),

  han_xu_ly: optionalDateString,
  ngay_hoan_thanh: optionalDateString,

  ghi_chu: z.string().nullable().optional(),

  created_at: z.string().nullable().optional()
})

export type IncomingDocumentsFormValues = z.infer<typeof incomingDocumentsSchema>
