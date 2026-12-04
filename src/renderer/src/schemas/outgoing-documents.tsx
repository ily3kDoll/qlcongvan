import { z } from 'zod'

const optionalDateString = z
  .string()
  .regex(/^(\d{4}-\d{2}-\d{2})?$/, 'Ngày phải đúng định dạng YYYY-MM-DD')
  .nullable()
  .optional()

export const outgoingDocumentsSchema = z.object({
  so_di: z
    .number()
    .int({ message: 'Số đi phải là số nguyên' })
    .positive({ message: 'Số đi phải lớn hơn 0' })
    .nullable()
    .optional(),

  so_ky_hieu: z.string().max(100, 'Số ký hiệu tối đa 100 ký tự').nullable().optional(),

  ngay_ban_hanh: optionalDateString,
  loai_van_ban: z.string().nullable().optional(),
  trich_yeu: z.string().nullable().optional(),

  don_vi_chu_tri: z.string().nullable().optional(),
  nguoi_ky: z.string().nullable().optional(),
  do_khan: z.string().nullable().optional(),
  do_mat: z.string().nullable().optional(),
  link_file: z.string().nullable().optional(),

  noi_nhan: z.string().nullable().optional(),
  kinh_gui: z.string().nullable().optional(),
  hinh_thuc_gui: z.string().nullable().optional(),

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
