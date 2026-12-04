import { getDaysDiffFromToday } from '@/lib/date'
import { IncomingDocumentsData } from '@shared/type'

export function getIncomingDocumentStatus(doc: Partial<IncomingDocumentsData>): {
  label: string
  className: string
} {
  if (!doc.don_vi_chu_tri?.trim() && !doc.nguoi_xu_ly?.trim()) {
    return { label: 'Chưa giao xử lý', className: 'bg-slate-100 text-slate-700 border-slate-200' }
  }

  if (doc.ngay_hoan_thanh) {
    return { label: 'Đã xong', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' }
  }

  const diffDays = getDaysDiffFromToday(doc.han_xu_ly)
  if (diffDays === null) {
    return { label: 'Đang xử lý', className: 'bg-blue-50 text-blue-700 border-blue-200' }
  }

  if (diffDays < 0) {
    return {
      label: `Quá hạn (${Math.abs(diffDays)} ngày)`,
      className: 'bg-red-50 text-red-700 border-red-200'
    }
  }

  if (diffDays <= 3) {
    return {
      label: `Sắp tới hạn (Còn ${diffDays} ngày)`,
      className: 'bg-amber-50 text-amber-700 border-amber-200'
    }
  }

  return {
    label: `Đang xử lý (Còn ${diffDays} ngày)`,
    className: 'bg-blue-50 text-blue-700 border-blue-200'
  }
}
