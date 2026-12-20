const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/

interface ColorStop {
  days: number
  rgb: readonly [number, number, number]
}

// Thang chuyển sắc liên tục theo số ngày xử lý:
// 0 ngày = đỏ đậm nhất (#dc2626) -> cam (#ea580c) -> vàng (#ca8a04) -> xanh lá (#16a34a, >= 14 ngày)
const URGENCY_COLOR_STOPS: readonly ColorStop[] = [
  { days: 0, rgb: [220, 38, 38] },
  { days: 3, rgb: [234, 88, 12] },
  { days: 7, rgb: [202, 138, 4] },
  { days: 14, rgb: [22, 163, 74] }
]

function toHexChannel(value: number): string {
  const clamped = Math.max(0, Math.min(255, Math.round(value)))
  return clamped.toString(16).padStart(2, '0')
}

export function isValidHexColor(value: string | null | undefined): value is string {
  return typeof value === 'string' && HEX_COLOR_REGEX.test(value.trim())
}

export function getUrgencyColorByDays(days: number | null | undefined): string {
  if (typeof days !== 'number' || Number.isNaN(days)) {
    return '#dc2626'
  }

  const clampedDays = Math.max(0, Math.min(14, days))

  for (let i = 0; i < URGENCY_COLOR_STOPS.length - 1; i++) {
    const start = URGENCY_COLOR_STOPS[i]
    const end = URGENCY_COLOR_STOPS[i + 1]
    if (clampedDays >= start.days && clampedDays <= end.days) {
      const ratio = (clampedDays - start.days) / (end.days - start.days)
      const r = start.rgb[0] + (end.rgb[0] - start.rgb[0]) * ratio
      const g = start.rgb[1] + (end.rgb[1] - start.rgb[1]) * ratio
      const b = start.rgb[2] + (end.rgb[2] - start.rgb[2]) * ratio
      return `#${toHexChannel(r)}${toHexChannel(g)}${toHexChannel(b)}`
    }
  }

  return '#16a34a'
}

export function resolveUrgencyColor(
  mauSac?: string | null,
  soNgayXuLy?: number | null
): string | null {
  if (isValidHexColor(mauSac)) {
    return mauSac.trim().toLowerCase()
  }
  if (typeof soNgayXuLy === 'number' && !Number.isNaN(soNgayXuLy)) {
    return getUrgencyColorByDays(soNgayXuLy)
  }
  return null
}

export function hexToRgba(hex: string, alpha: number): string {
  if (!isValidHexColor(hex)) return `rgba(220, 38, 38, ${alpha})`
  const clean = hex.trim().slice(1)
  const r = parseInt(clean.slice(0, 2), 16)
  const g = parseInt(clean.slice(2, 4), 16)
  const b = parseInt(clean.slice(4, 6), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}
