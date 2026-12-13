import { type ChartConfig } from '@/components/ui/chart'

export const MONTHLY_TREND_CONFIG = {
  incoming: {
    label: 'Văn bản đến',
    color: 'var(--chart-1)'
  },
  outgoing: {
    label: 'Văn bản đi',
    color: 'var(--chart-2)'
  }
} satisfies ChartConfig

export const INCOMING_STATUS_CONFIG = {
  count: {
    label: 'Số lượng'
  },
  unassigned: {
    label: 'Chưa giao',
    color: 'var(--chart-3)'
  },
  in_progress: {
    label: 'Đang xử lý',
    color: 'var(--chart-2)'
  },
  due_soon: {
    label: 'Sắp tới hạn',
    color: 'var(--chart-4)'
  },
  overdue: {
    label: 'Quá hạn',
    color: 'var(--destructive)'
  },
  completed: {
    label: 'Đã xong',
    color: 'var(--chart-1)'
  }
} satisfies ChartConfig

export const OUTGOING_STATUS_CONFIG = {
  count: {
    label: 'Số lượng'
  },
  unnumbered: {
    label: 'Chưa cấp số',
    color: 'var(--chart-3)'
  },
  unsent: {
    label: 'Chưa gửi',
    color: 'var(--chart-4)'
  },
  sent: {
    label: 'Đã gửi',
    color: 'var(--chart-2)'
  }
} satisfies ChartConfig

export const DEPARTMENT_COMPARISON_CONFIG = {
  incoming: {
    label: 'Văn bản đến',
    color: 'var(--chart-1)'
  },
  outgoing: {
    label: 'Văn bản đi',
    color: 'var(--chart-2)'
  }
} satisfies ChartConfig

export const INCOMING_DEPARTMENT_PROGRESS_CONFIG = {
  completed: {
    label: 'Đã xong',
    color: 'var(--chart-2)'
  },
  overdue: {
    label: 'Quá hạn',
    color: 'var(--destructive)'
  },
  remaining: {
    label: 'Đang / Chưa xử lý',
    color: 'var(--chart-4)'
  }
} satisfies ChartConfig

export const DOCUMENT_TYPE_CONFIG = {
  incoming: {
    label: 'Văn bản đến',
    color: 'var(--chart-1)'
  },
  outgoing: {
    label: 'Văn bản đi',
    color: 'var(--chart-2)'
  }
} satisfies ChartConfig

export function formatPercent(part: number, total: number): string {
  if (total <= 0) return '0%'
  return `${Math.round((part / total) * 100)}%`
}

export function truncateAxisLabel(value: string, maxLength = 18): string {
  if (value.length <= maxLength) return value
  return `${value.slice(0, maxLength - 1)}…`
}
