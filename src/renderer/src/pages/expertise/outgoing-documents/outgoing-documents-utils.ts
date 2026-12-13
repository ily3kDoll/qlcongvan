import { OutgoingDocumentsData } from '@shared/type'

export const OUTGOING_RELATION_FIELDS = {
  type: { idField: 'type_id', nameField: 'type_name' },
  department: { idField: 'department_id', nameField: 'department_name' },
  signer: { idField: 'nguoi_ky_id', nameField: 'signer_name' },
  urgency: { idField: 'urgency_id', nameField: 'urgency_name' },
  confidentiality: { idField: 'confidentiality_id', nameField: 'confidentiality_name' },
  delivery: { idField: 'delivery_id', nameField: 'delivery_name' }
} as const

export type OutgoingRelationKey = keyof typeof OUTGOING_RELATION_FIELDS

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
