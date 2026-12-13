import { memo, useMemo } from 'react'
import type { JSX, ReactNode } from 'react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Label,
  Pie,
  PieChart,
  XAxis,
  YAxis
} from 'recharts'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle
} from '@/components/ui/card'
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig
} from '@/components/ui/chart'
import { Skeleton } from '@/components/ui/skeleton'
import {
  type DepartmentDocumentStat,
  type DocumentTypeStat,
  type MonthlyDocumentStat,
  type StatusStatItem
} from '@shared/type'
import {
  DEPARTMENT_COMPARISON_CONFIG,
  DOCUMENT_TYPE_CONFIG,
  formatPercent,
  INCOMING_DEPARTMENT_PROGRESS_CONFIG,
  INCOMING_STATUS_CONFIG,
  MONTHLY_TREND_CONFIG,
  OUTGOING_STATUS_CONFIG,
  truncateAxisLabel
} from './chart-configs'

interface ChartCardShellProps {
  title: string
  description: string
  footer?: ReactNode
  isLoading: boolean
  isEmpty: boolean
  emptyMessage: string
  children: ReactNode
}

function ChartCardShell({
  title,
  description,
  footer,
  isLoading,
  isEmpty,
  emptyMessage,
  children
}: ChartCardShellProps): JSX.Element {
  return (
    <Card className="flex flex-col">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="flex-1">
        {isLoading ? (
          <Skeleton className="h-[260px] w-full rounded-lg" />
        ) : isEmpty ? (
          <div className="flex h-[260px] items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground">
            {emptyMessage}
          </div>
        ) : (
          children
        )}
      </CardContent>
      {footer ? <CardFooter className="text-xs text-muted-foreground">{footer}</CardFooter> : null}
    </Card>
  )
}

export const MonthlyComparisonChart = memo(function MonthlyComparisonChart({
  data,
  scopeLabel,
  isLoading
}: {
  data: MonthlyDocumentStat[]
  scopeLabel: string
  isLoading: boolean
}): JSX.Element {
  const hasData = data.some((item) => item.incoming > 0 || item.outgoing > 0)

  return (
    <ChartCardShell
      title="Xu hướng văn bản đến và văn bản đi theo tháng"
      description={`So sánh số lượng văn bản tiếp nhận và phát hành trong 12 tháng (${scopeLabel})`}
      isLoading={isLoading}
      isEmpty={!hasData}
      emptyMessage="Chưa có dữ liệu văn bản trong khoảng thời gian đã chọn."
    >
      <ChartContainer config={MONTHLY_TREND_CONFIG} className="h-[280px] w-full">
        <AreaChart accessibilityLayer data={data} margin={{ left: 4, right: 12, top: 8 }}>
          <defs>
            <linearGradient id="fillIncomingOverview" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="var(--color-incoming)" stopOpacity={0.35} />
              <stop offset="95%" stopColor="var(--color-incoming)" stopOpacity={0.04} />
            </linearGradient>
            <linearGradient id="fillOutgoingOverview" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="var(--color-outgoing)" stopOpacity={0.35} />
              <stop offset="95%" stopColor="var(--color-outgoing)" stopOpacity={0.04} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={36} />
          <ChartTooltip content={<ChartTooltipContent indicator="dot" />} />
          <ChartLegend content={<ChartLegendContent />} />
          <Area
            dataKey="incoming"
            type="monotone"
            fill="url(#fillIncomingOverview)"
            stroke="var(--color-incoming)"
            strokeWidth={2}
          />
          <Area
            dataKey="outgoing"
            type="monotone"
            fill="url(#fillOutgoingOverview)"
            stroke="var(--color-outgoing)"
            strokeWidth={2}
          />
        </AreaChart>
      </ChartContainer>
    </ChartCardShell>
  )
})

export const IncomingMonthlyChart = memo(function IncomingMonthlyChart({
  data,
  scopeLabel,
  isLoading
}: {
  data: MonthlyDocumentStat[]
  scopeLabel: string
  isLoading: boolean
}): JSX.Element {
  const hasData = data.some((item) => item.incoming > 0)

  return (
    <ChartCardShell
      title="Văn bản đến theo tháng"
      description={`Biến động lượng văn bản đến qua 12 tháng (${scopeLabel})`}
      isLoading={isLoading}
      isEmpty={!hasData}
      emptyMessage="Chưa có văn bản đến trong khoảng thời gian đã chọn."
    >
      <ChartContainer config={MONTHLY_TREND_CONFIG} className="h-[260px] w-full">
        <AreaChart accessibilityLayer data={data} margin={{ left: 4, right: 12, top: 8 }}>
          <defs>
            <linearGradient id="fillIncomingSingle" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="var(--color-incoming)" stopOpacity={0.4} />
              <stop offset="95%" stopColor="var(--color-incoming)" stopOpacity={0.05} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={36} />
          <ChartTooltip content={<ChartTooltipContent indicator="dot" />} />
          <Area
            dataKey="incoming"
            type="monotone"
            fill="url(#fillIncomingSingle)"
            stroke="var(--color-incoming)"
            strokeWidth={2}
          />
        </AreaChart>
      </ChartContainer>
    </ChartCardShell>
  )
})

export const OutgoingMonthlyChart = memo(function OutgoingMonthlyChart({
  data,
  scopeLabel,
  isLoading
}: {
  data: MonthlyDocumentStat[]
  scopeLabel: string
  isLoading: boolean
}): JSX.Element {
  const hasData = data.some((item) => item.outgoing > 0)

  return (
    <ChartCardShell
      title="Văn bản đi theo tháng"
      description={`Biến động lượng văn bản phát hành qua 12 tháng (${scopeLabel})`}
      isLoading={isLoading}
      isEmpty={!hasData}
      emptyMessage="Chưa có văn bản đi trong khoảng thời gian đã chọn."
    >
      <ChartContainer config={MONTHLY_TREND_CONFIG} className="h-[260px] w-full">
        <AreaChart accessibilityLayer data={data} margin={{ left: 4, right: 12, top: 8 }}>
          <defs>
            <linearGradient id="fillOutgoingSingle" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="var(--color-outgoing)" stopOpacity={0.4} />
              <stop offset="95%" stopColor="var(--color-outgoing)" stopOpacity={0.05} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={36} />
          <ChartTooltip content={<ChartTooltipContent indicator="dot" />} />
          <Area
            dataKey="outgoing"
            type="monotone"
            fill="url(#fillOutgoingSingle)"
            stroke="var(--color-outgoing)"
            strokeWidth={2}
          />
        </AreaChart>
      </ChartContainer>
    </ChartCardShell>
  )
})

function StatusDonutCard({
  title,
  description,
  centerCaption,
  items,
  config,
  emptyMessage,
  isLoading
}: {
  title: string
  description: string
  centerCaption: string
  items: StatusStatItem[]
  config: ChartConfig
  emptyMessage: string
  isLoading: boolean
}): JSX.Element {
  const { total, chartData } = useMemo(() => {
    const sum = items.reduce((acc, item) => acc + item.count, 0)
    const mapped = items
      .filter((item) => item.count > 0)
      .map((item) => ({
        ...item,
        fill: `var(--color-${item.key})`
      }))
    return { total: sum, chartData: mapped }
  }, [items])

  return (
    <ChartCardShell
      title={title}
      description={description}
      isLoading={isLoading}
      isEmpty={total === 0}
      emptyMessage={emptyMessage}
      footer={
        total > 0 ? (
          <div className="flex w-full flex-wrap items-center gap-x-4 gap-y-1.5">
            {items.map((item) => {
              const color = config[item.key]?.color
              return (
                <div key={item.key} className="flex items-center gap-1.5">
                  <span
                    className="size-2 shrink-0 rounded-[2px]"
                    style={{ backgroundColor: color }}
                  />
                  <span>{item.label}:</span>
                  <strong className="font-medium text-foreground tabular-nums">
                    {item.count} ({formatPercent(item.count, total)})
                  </strong>
                </div>
              )
            })}
          </div>
        ) : undefined
      }
    >
      <ChartContainer config={config} className="mx-auto h-[250px] w-full max-w-[340px]">
        <PieChart accessibilityLayer>
          <ChartTooltip content={<ChartTooltipContent nameKey="key" hideLabel />} />
          <Pie
            data={chartData}
            dataKey="count"
            nameKey="key"
            innerRadius={64}
            outerRadius={96}
            strokeWidth={2}
          >
            <Label
              content={({ viewBox }) => {
                if (viewBox && 'cx' in viewBox && 'cy' in viewBox) {
                  return (
                    <text
                      x={viewBox.cx}
                      y={viewBox.cy}
                      textAnchor="middle"
                      dominantBaseline="middle"
                    >
                      <tspan
                        x={viewBox.cx}
                        y={viewBox.cy}
                        className="fill-foreground text-2xl font-bold tabular-nums"
                      >
                        {total.toLocaleString('vi-VN')}
                      </tspan>
                      <tspan
                        x={viewBox.cx}
                        y={(viewBox.cy ?? 0) + 20}
                        className="fill-muted-foreground text-xs"
                      >
                        {centerCaption}
                      </tspan>
                    </text>
                  )
                }
                return null
              }}
            />
          </Pie>
        </PieChart>
      </ChartContainer>
    </ChartCardShell>
  )
}

export const IncomingStatusChart = memo(function IncomingStatusChart({
  items,
  isLoading
}: {
  items: StatusStatItem[]
  isLoading: boolean
}): JSX.Element {
  return (
    <StatusDonutCard
      title="Tình trạng xử lý văn bản đến"
      description="Phân bố theo trạng thái giao xử lý, hạn xử lý và hoàn thành"
      centerCaption="Văn bản đến"
      items={items}
      config={INCOMING_STATUS_CONFIG}
      emptyMessage="Chưa có văn bản đến để thống kê trạng thái."
      isLoading={isLoading}
    />
  )
})

export const OutgoingStatusChart = memo(function OutgoingStatusChart({
  items,
  isLoading
}: {
  items: StatusStatItem[]
  isLoading: boolean
}): JSX.Element {
  return (
    <StatusDonutCard
      title="Trạng thái phát hành văn bản đi"
      description="Phân bố theo tình trạng cấp số ký hiệu và ngày gửi"
      centerCaption="Văn bản đi"
      items={items}
      config={OUTGOING_STATUS_CONFIG}
      emptyMessage="Chưa có văn bản đi để thống kê trạng thái."
      isLoading={isLoading}
    />
  )
})

export const DepartmentComparisonChart = memo(function DepartmentComparisonChart({
  data,
  isLoading
}: {
  data: DepartmentDocumentStat[]
  isLoading: boolean
}): JSX.Element {
  const chartHeight = Math.max(260, data.length * 42)

  return (
    <ChartCardShell
      title="Phân bổ theo Đơn vị chủ trì / soạn thảo"
      description="Top 10 đơn vị theo tổng số văn bản đến và văn bản đi"
      isLoading={isLoading}
      isEmpty={data.length === 0}
      emptyMessage="Chưa có dữ liệu phân bổ theo đơn vị."
    >
      <ChartContainer
        config={DEPARTMENT_COMPARISON_CONFIG}
        className="w-full"
        style={{ height: `${chartHeight}px` }}
      >
        <BarChart
          accessibilityLayer
          data={data}
          layout="vertical"
          margin={{ left: 8, right: 16, top: 8, bottom: 8 }}
        >
          <CartesianGrid horizontal={false} />
          <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} />
          <YAxis
            dataKey="name"
            type="category"
            width={136}
            tickLine={false}
            axisLine={false}
            tickFormatter={(value: string) => truncateAxisLabel(value, 20)}
          />
          <ChartTooltip content={<ChartTooltipContent indicator="dashed" />} />
          <ChartLegend content={<ChartLegendContent />} />
          <Bar dataKey="incoming" fill="var(--color-incoming)" radius={[0, 4, 4, 0]} />
          <Bar dataKey="outgoing" fill="var(--color-outgoing)" radius={[0, 4, 4, 0]} />
        </BarChart>
      </ChartContainer>
    </ChartCardShell>
  )
})

export const IncomingDepartmentProgressChart = memo(function IncomingDepartmentProgressChart({
  data,
  isLoading
}: {
  data: DepartmentDocumentStat[]
  isLoading: boolean
}): JSX.Element {
  const rows = useMemo(
    () =>
      data
        .filter((item) => item.incoming > 0)
        .map((item) => ({
          name: item.name,
          completed: item.completed,
          overdue: item.overdue,
          remaining: Math.max(0, item.incoming - item.completed - item.overdue)
        })),
    [data]
  )

  const chartHeight = Math.max(260, rows.length * 40)

  return (
    <ChartCardShell
      title="Tiến độ xử lý văn bản đến theo đơn vị"
      description="So sánh số văn bản đã xong, quá hạn và đang xử lý của từng đơn vị"
      isLoading={isLoading}
      isEmpty={rows.length === 0}
      emptyMessage="Chưa có văn bản đến theo đơn vị."
    >
      <ChartContainer
        config={INCOMING_DEPARTMENT_PROGRESS_CONFIG}
        className="w-full"
        style={{ height: `${chartHeight}px` }}
      >
        <BarChart
          accessibilityLayer
          data={rows}
          layout="vertical"
          margin={{ left: 8, right: 16, top: 8, bottom: 8 }}
        >
          <CartesianGrid horizontal={false} />
          <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} />
          <YAxis
            dataKey="name"
            type="category"
            width={136}
            tickLine={false}
            axisLine={false}
            tickFormatter={(value: string) => truncateAxisLabel(value, 20)}
          />
          <ChartTooltip content={<ChartTooltipContent indicator="dashed" />} />
          <ChartLegend content={<ChartLegendContent />} />
          <Bar dataKey="completed" stackId="progress" fill="var(--color-completed)" />
          <Bar dataKey="remaining" stackId="progress" fill="var(--color-remaining)" />
          <Bar
            dataKey="overdue"
            stackId="progress"
            fill="var(--color-overdue)"
            radius={[0, 4, 4, 0]}
          />
        </BarChart>
      </ChartContainer>
    </ChartCardShell>
  )
})

export const OutgoingDepartmentChart = memo(function OutgoingDepartmentChart({
  data,
  isLoading
}: {
  data: DepartmentDocumentStat[]
  isLoading: boolean
}): JSX.Element {
  const rows = useMemo(() => data.filter((item) => item.outgoing > 0), [data])
  const chartHeight = Math.max(260, rows.length * 40)

  return (
    <ChartCardShell
      title="Văn bản đi theo Đơn vị soạn thảo"
      description="Số lượng văn bản phát hành của từng phòng ban / đơn vị"
      isLoading={isLoading}
      isEmpty={rows.length === 0}
      emptyMessage="Chưa có văn bản đi theo đơn vị."
    >
      <ChartContainer
        config={DEPARTMENT_COMPARISON_CONFIG}
        className="w-full"
        style={{ height: `${chartHeight}px` }}
      >
        <BarChart
          accessibilityLayer
          data={rows}
          layout="vertical"
          margin={{ left: 8, right: 16, top: 8, bottom: 8 }}
        >
          <CartesianGrid horizontal={false} />
          <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} />
          <YAxis
            dataKey="name"
            type="category"
            width={136}
            tickLine={false}
            axisLine={false}
            tickFormatter={(value: string) => truncateAxisLabel(value, 20)}
          />
          <ChartTooltip content={<ChartTooltipContent indicator="dashed" />} />
          <Bar dataKey="outgoing" fill="var(--color-outgoing)" radius={[0, 4, 4, 0]} />
        </BarChart>
      </ChartContainer>
    </ChartCardShell>
  )
})

export const DocumentTypeComparisonChart = memo(function DocumentTypeComparisonChart({
  data,
  isLoading
}: {
  data: DocumentTypeStat[]
  isLoading: boolean
}): JSX.Element {
  return (
    <ChartCardShell
      title="Phân bổ theo Loại văn bản"
      description="Top 10 loại văn bản phổ biến (Công văn, Quyết định, Thông báo…)"
      isLoading={isLoading}
      isEmpty={data.length === 0}
      emptyMessage="Chưa có dữ liệu theo loại văn bản."
    >
      <ChartContainer config={DOCUMENT_TYPE_CONFIG} className="h-[280px] w-full">
        <BarChart accessibilityLayer data={data} margin={{ left: 4, right: 12, top: 8, bottom: 8 }}>
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="name"
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            tickFormatter={(value: string) => truncateAxisLabel(value, 14)}
          />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={36} />
          <ChartTooltip content={<ChartTooltipContent indicator="dashed" />} />
          <ChartLegend content={<ChartLegendContent />} />
          <Bar dataKey="incoming" fill="var(--color-incoming)" radius={[4, 4, 0, 0]} />
          <Bar dataKey="outgoing" fill="var(--color-outgoing)" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ChartContainer>
    </ChartCardShell>
  )
})

export const IncomingDocumentTypeChart = memo(function IncomingDocumentTypeChart({
  data,
  isLoading
}: {
  data: DocumentTypeStat[]
  isLoading: boolean
}): JSX.Element {
  const rows = useMemo(() => data.filter((item) => item.incoming > 0), [data])

  return (
    <ChartCardShell
      title="Loại văn bản đến"
      description="Số lượng văn bản đến theo từng loại tài liệu"
      isLoading={isLoading}
      isEmpty={rows.length === 0}
      emptyMessage="Chưa có dữ liệu loại văn bản đến."
    >
      <ChartContainer config={DOCUMENT_TYPE_CONFIG} className="h-[260px] w-full">
        <BarChart accessibilityLayer data={rows} margin={{ left: 4, right: 12, top: 8, bottom: 8 }}>
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="name"
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            tickFormatter={(value: string) => truncateAxisLabel(value, 14)}
          />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={36} />
          <ChartTooltip content={<ChartTooltipContent indicator="dashed" />} />
          <Bar dataKey="incoming" fill="var(--color-incoming)" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ChartContainer>
    </ChartCardShell>
  )
})

export const OutgoingDocumentTypeChart = memo(function OutgoingDocumentTypeChart({
  data,
  isLoading
}: {
  data: DocumentTypeStat[]
  isLoading: boolean
}): JSX.Element {
  const rows = useMemo(() => data.filter((item) => item.outgoing > 0), [data])

  return (
    <ChartCardShell
      title="Loại văn bản đi"
      description="Số lượng văn bản phát hành theo từng loại tài liệu"
      isLoading={isLoading}
      isEmpty={rows.length === 0}
      emptyMessage="Chưa có dữ liệu loại văn bản đi."
    >
      <ChartContainer config={DOCUMENT_TYPE_CONFIG} className="h-[260px] w-full">
        <BarChart accessibilityLayer data={rows} margin={{ left: 4, right: 12, top: 8, bottom: 8 }}>
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="name"
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            tickFormatter={(value: string) => truncateAxisLabel(value, 14)}
          />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={36} />
          <ChartTooltip content={<ChartTooltipContent indicator="dashed" />} />
          <Bar dataKey="outgoing" fill="var(--color-outgoing)" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ChartContainer>
    </ChartCardShell>
  )
})
