import { addDaysToDateInputValue, getDaysDiffFromToday, toDateInputValue } from '@/lib/date'
import { IncomingDocumentsData } from '@shared/type'

export const INCOMING_RELATION_FIELDS = {
  partner: { idField: 'partner_id', nameField: 'partner_name' },
  type: { idField: 'type_id', nameField: 'type_name' },
  urgency: { idField: 'urgency_id', nameField: 'urgency_name' },
  confidentiality: { idField: 'confidentiality_id', nameField: 'confidentiality_name' },
  delivery: { idField: 'delivery_id', nameField: 'delivery_name' },
  requirement: { idField: 'requirement_id', nameField: 'requirement_name' },
  department: { idField: 'department_id', nameField: 'department_name' },
  people: { idField: 'people_id', nameField: 'people_name' }
} as const

export type IncomingRelationKey = keyof typeof INCOMING_RELATION_FIELDS

export function calculateIncomingDeadline(
  ngayDen: string | Date | null | undefined,
  urgencyDays: number | null | undefined
): string | null {
  if (typeof urgencyDays !== 'number' || !Number.isFinite(urgencyDays) || urgencyDays < 0) {
    return null
  }
  return addDaysToDateInputValue(ngayDen, urgencyDays)
}

export function shouldAutoRecalculateIncomingDeadline(params: {
  isManuallyEdited: boolean
  currentDeadline?: string | Date | null
  previousNgayDen?: string | Date | null
  urgencyId?: number | null
  urgencyDays?: number | null
}): boolean {
  if (params.isManuallyEdited) return false
  if (params.urgencyId == null || typeof params.urgencyDays !== 'number') return false

  const normalizedDeadline = params.currentDeadline ? toDateInputValue(params.currentDeadline) : ''
  if (!normalizedDeadline) return true

  const previousExpectedDeadline = calculateIncomingDeadline(
    params.previousNgayDen,
    params.urgencyDays
  )
  return previousExpectedDeadline !== null && normalizedDeadline === previousExpectedDeadline
}

export function hasIncomingAssignee(doc: Partial<IncomingDocumentsData>): boolean {
  return Boolean(
    doc.department_id || doc.department_name?.trim() || doc.people_id || doc.people_name?.trim()
  )
}

export function getIncomingDocumentStatus(doc: Partial<IncomingDocumentsData>): {
  label: string
  className: string
} {
  if (!hasIncomingAssignee(doc)) {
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

export function formatIncomingDocumentDeleteSummary(
  doc?: Partial<IncomingDocumentsData> | null
): string {
  if (!doc) return 'này'

  const parts: string[] = []
  if (doc.so_den != null) {
    parts.push(`Số đến ${doc.so_den}`)
  }
  const soKyHieu = doc.so_ky_hieu_goc?.trim()
  if (soKyHieu) {
    parts.push(`(${soKyHieu})`)
  }
  const trichYeu = doc.trich_yeu?.trim()
  if (trichYeu) {
    const truncated = trichYeu.length > 100 ? `${trichYeu.slice(0, 100)}…` : trichYeu
    parts.push(`— "${truncated}"`)
  }

  if (parts.length > 0) {
    return parts.join(' ')
  }

  return doc.id != null ? `#${doc.id}` : 'này'
}
