import { memo } from 'react'
import type { JSX } from 'react'
import { AlertTriangle, FileStack, Inbox, Send } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import {
  Card,
  CardAction,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle
} from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { type DocumentStatisticsData } from '@shared/type'
import { formatPercent } from './chart-configs'

interface StatisticsKpiCardsProps {
  summary?: DocumentStatisticsData['summary']
  scopeDescription: string
  isLoading: boolean
}

export const StatisticsKpiCards = memo(function StatisticsKpiCards({
  summary,
  scopeDescription,
  isLoading
}: StatisticsKpiCardsProps): JSX.Element {
  if (isLoading && !summary) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <Card key={item}>
            <CardHeader>
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-8 w-20" />
            </CardHeader>
            <CardFooter>
              <Skeleton className="h-4 w-40" />
            </CardFooter>
          </Card>
        ))}
      </div>
    )
  }

  const totalIncoming = summary?.totalIncoming ?? 0
  const totalOutgoing = summary?.totalOutgoing ?? 0
  const totalAll = totalIncoming + totalOutgoing
  const incomingCompleted = summary?.incomingCompleted ?? 0
  const incomingOverdue = summary?.incomingOverdue ?? 0
  const incomingDueSoon = summary?.incomingDueSoon ?? 0
  const incomingInProgress = summary?.incomingInProgress ?? 0
  const incomingUnassigned = summary?.incomingUnassigned ?? 0
  const outgoingSent = summary?.outgoingSent ?? 0
  const outgoingUnsent = summary?.outgoingUnsent ?? 0
  const outgoingUnnumbered = summary?.outgoingUnnumbered ?? 0
  const attentionCount = incomingOverdue + incomingDueSoon

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Card>
        <CardHeader>
          <CardDescription className="flex items-center gap-1.5">
            <Inbox aria-hidden="true" className="size-4 text-muted-foreground" />
            <span>Tổng văn bản đến</span>
          </CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums">
            {totalIncoming.toLocaleString('vi-VN')}
          </CardTitle>
          <CardAction>
            <Badge variant="secondary">
              {formatPercent(incomingCompleted, totalIncoming)} xong
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="text-xs text-muted-foreground">
          Đã xong {incomingCompleted} · Đang xử lý {incomingInProgress} · Chưa giao{' '}
          {incomingUnassigned}
        </CardFooter>
      </Card>

      <Card>
        <CardHeader>
          <CardDescription className="flex items-center gap-1.5">
            <Send aria-hidden="true" className="size-4 text-muted-foreground" />
            <span>Tổng văn bản đi</span>
          </CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums">
            {totalOutgoing.toLocaleString('vi-VN')}
          </CardTitle>
          <CardAction>
            <Badge variant="secondary">{formatPercent(outgoingSent, totalOutgoing)} đã gửi</Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="text-xs text-muted-foreground">
          Đã gửi {outgoingSent} · Chưa gửi {outgoingUnsent} · Chưa cấp số {outgoingUnnumbered}
        </CardFooter>
      </Card>

      <Card>
        <CardHeader>
          <CardDescription className="flex items-center gap-1.5">
            <AlertTriangle aria-hidden="true" className="size-4 text-muted-foreground" />
            <span>Cần chú ý tiến độ</span>
          </CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums">
            {attentionCount.toLocaleString('vi-VN')}
          </CardTitle>
          <CardAction>
            <Badge variant={incomingOverdue > 0 ? 'destructive' : 'secondary'}>
              {incomingOverdue > 0 ? `${incomingOverdue} quá hạn` : 'Không quá hạn'}
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="text-xs text-muted-foreground">
          Quá hạn {incomingOverdue} · Sắp tới hạn (≤ 3 ngày) {incomingDueSoon}
        </CardFooter>
      </Card>

      <Card>
        <CardHeader>
          <CardDescription className="flex items-center gap-1.5">
            <FileStack aria-hidden="true" className="size-4 text-muted-foreground" />
            <span>Tổng lưu lượng văn bản</span>
          </CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums">
            {totalAll.toLocaleString('vi-VN')}
          </CardTitle>
          <CardAction>
            <Badge variant="outline">{formatPercent(totalIncoming, totalAll)} đến</Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="truncate text-xs text-muted-foreground">
          {scopeDescription}
        </CardFooter>
      </Card>
    </div>
  )
})
