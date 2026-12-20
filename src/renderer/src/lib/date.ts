const DATE_ONLY_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/

export const parseLocalDate = (value?: string | Date | null): Date | null => {
  if (!value) return null

  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (!trimmed) return null

    const match = DATE_ONLY_REGEX.exec(trimmed)
    if (match) {
      const year = Number(match[1])
      const month = Number(match[2])
      const day = Number(match[3])
      const localDate = new Date(year, month - 1, day)
      if (
        localDate.getFullYear() === year &&
        localDate.getMonth() === month - 1 &&
        localDate.getDate() === day
      ) {
        return localDate
      }
      return null
    }

    const parsed = new Date(trimmed)
    return Number.isNaN(parsed.getTime()) ? null : parsed
  }

  return Number.isNaN(value.getTime()) ? null : value
}

export const toDateInputValue = (value?: string | Date | null): string => {
  if (!value) return ''

  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (!trimmed) return ''
    if (DATE_ONLY_REGEX.test(trimmed)) return trimmed
  }

  const date = parseLocalDate(value)
  if (!date) return ''

  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export const getTodayDateInputValue = (): string => toDateInputValue(new Date())

export const addDaysToDateInputValue = (
  baseDate: string | Date | null | undefined,
  days: number
): string | null => {
  if (!Number.isFinite(days)) return null
  const wholeDays = Math.trunc(days)
  if (wholeDays < 0) return null

  const parsedBase = parseLocalDate(baseDate) ?? parseLocalDate(getTodayDateInputValue())
  if (!parsedBase) return null

  const target = new Date(
    parsedBase.getFullYear(),
    parsedBase.getMonth(),
    parsedBase.getDate() + wholeDays
  )
  return toDateInputValue(target)
}

export const isValidDateInputValue = (value?: string | null): boolean => {
  if (!value) return true
  return DATE_ONLY_REGEX.test(value) && parseLocalDate(value) !== null
}

export const formatDate = (value?: string | Date | null): string => {
  const date = parseLocalDate(value)
  if (!date) return ''
  return date.toLocaleDateString('vi-VN')
}

export const formatDateTime = (value?: string | Date | null): string => {
  const date = parseLocalDate(value)
  if (!date) return ''
  return date.toLocaleString('vi-VN')
}

export const getDaysDiffFromToday = (value?: string | Date | null): number | null => {
  const target = parseLocalDate(value)
  if (!target) return null

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const targetMidnight = new Date(target.getFullYear(), target.getMonth(), target.getDate())
  return Math.round((targetMidnight.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
}
