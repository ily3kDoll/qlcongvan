import { OutgoingDocumentsData } from 'src/shared/type'

export function getDocumentStatus(document: Partial<OutgoingDocumentsData>): {
  label: string
  className: string
} {
  if (!document.so_ky_hieu?.trim()) {
    return { label: 'Chưa cấp số', className: 'bg-slate-100 text-slate-700 border-slate-200' }
  }
  if (!document.ngay_gui) {
    return { label: 'Chưa gửi', className: 'bg-amber-50 text-amber-700 border-amber-200' }
  }
  return { label: 'Đã gửi', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' }
}
