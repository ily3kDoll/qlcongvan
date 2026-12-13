import { useMemo, useState } from 'react'
import type { JSX } from 'react'
import { BarChart3, RefreshCw } from 'lucide-react'
import { useDepartments } from '@/apis/department'
import { useDocumentStatistics } from '@/apis/statistics'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'
import {
  type DepartmentData,
  type DepartmentDocumentStat,
  type DocumentTypeStat,
  type MonthlyDocumentStat,
  type StatusStatItem
} from '@shared/type'
import {
  DepartmentComparisonChart,
  DocumentTypeComparisonChart,
  IncomingDepartmentProgressChart,
  IncomingDocumentTypeChart,
  IncomingMonthlyChart,
  IncomingStatusChart,
  MonthlyComparisonChart,
  OutgoingDepartmentChart,
  OutgoingDocumentTypeChart,
  OutgoingMonthlyChart,
  OutgoingStatusChart
} from './statistics-charts'
import { StatisticsKpiCards } from './statistics-kpi-cards'

type StatisticsTab = 'overview' | 'incoming' | 'outgoing'

const CURRENT_YEAR = new Date().getFullYear()
const EMPTY_DEPARTMENT_OPTIONS: DepartmentData[] = []
const EMPTY_MONTHLY: MonthlyDocumentStat[] = []
const EMPTY_STATUS: StatusStatItem[] = []
const EMPTY_DEPARTMENTS: DepartmentDocumentStat[] = []
const EMPTY_TYPES: DocumentTypeStat[] = []

export function Statistics(): JSX.Element {
  const [activeTab, setActiveTab] = useState<StatisticsTab>('overview')
  const [selectedYear, setSelectedYear] = useState<string>(String(CURRENT_YEAR))
  const [selectedDepartment, setSelectedDepartment] = useState<string>('all')

  const { data: departmentsRes } = useDepartments({ page: 1, limit: 1000 })
  const departments = departmentsRes?.data ?? EMPTY_DEPARTMENT_OPTIONS

  const queryParams = useMemo(
    () => ({
      year: selectedYear === 'all' ? null : Number(selectedYear),
      departmentId: selectedDepartment === 'all' ? null : Number(selectedDepartment)
    }),
    [selectedYear, selectedDepartment]
  )

  const statsQuery = useDocumentStatistics(queryParams)
  const data = statsQuery.data

  const yearOptions = useMemo(() => {
    const years = data?.availableYears ?? [CURRENT_YEAR]
    const set = new Set<number>([CURRENT_YEAR, ...years])
    if (selectedYear !== 'all') {
      const parsed = Number(selectedYear)
      if (Number.isInteger(parsed)) set.add(parsed)
    }
    return Array.from(set).sort((a, b) => b - a)
  }, [data?.availableYears, selectedYear])

  const selectedDepartmentLabel = useMemo(() => {
    if (selectedDepartment === 'all') return 'Tất cả đơn vị'
    return (
      departments.find((dept) => String(dept.id) === selectedDepartment)?.ten_don_vi ??
      'Đơn vị đã chọn'
    )
  }, [departments, selectedDepartment])

  const yearScopeLabel = selectedYear === 'all' ? 'Tất cả các năm' : `Năm ${selectedYear}`
  const scopeDescription = `${yearScopeLabel} · ${selectedDepartmentLabel}`
  const isInitialLoading = statsQuery.isPending && !data

  const handleResetFilters = (): void => {
    setSelectedYear(String(CURRENT_YEAR))
    setSelectedDepartment('all')
  }

  return (
    <div
      className="mx-auto flex w-full max-w-7xl flex-col gap-5 pb-10"
      aria-busy={statsQuery.isFetching}
    >
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <BarChart3 aria-hidden="true" className="size-6 text-primary" />
            <h1 className="text-xl font-bold tracking-wide text-foreground uppercase">
              THỐNG KÊ VĂN BẢN
            </h1>
          </div>
          <p className="text-xs text-muted-foreground">
            Tổng hợp trực tiếp từ cơ sở dữ liệu về xu hướng, tiến độ xử lý và phân bổ văn bản đến /
            văn bản đi.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void statsQuery.refetch()}
          disabled={statsQuery.isFetching}
        >
          <RefreshCw
            data-icon="inline-start"
            aria-hidden="true"
            className={cn(statsQuery.isFetching ? 'animate-spin' : '')}
          />
          Làm mới
        </Button>
      </div>

      {/* Filter Bar + Tabs */}
      <Tabs
        value={activeTab}
        onValueChange={(value) => setActiveTab(value as StatisticsTab)}
        className="flex flex-col gap-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-3">
          <TabsList>
            <TabsTrigger value="overview">Tổng quan</TabsTrigger>
            <TabsTrigger value="incoming">Văn bản đến</TabsTrigger>
            <TabsTrigger value="outgoing">Văn bản đi</TabsTrigger>
          </TabsList>

          <div className="flex flex-wrap items-center gap-2">
            <Select value={selectedYear} onValueChange={setSelectedYear}>
              <SelectTrigger className="w-[140px]" aria-label="Lọc theo năm">
                <SelectValue placeholder="Chọn năm" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="all">Tất cả năm</SelectItem>
                  {yearOptions.map((year) => (
                    <SelectItem key={year} value={String(year)}>
                      Năm {year}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>

            <Select value={selectedDepartment} onValueChange={setSelectedDepartment}>
              <SelectTrigger className="w-[220px]" aria-label="Lọc theo đơn vị">
                <SelectValue placeholder="Đơn vị chủ trì" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="all">Tất cả đơn vị</SelectItem>
                  {departments.map((dept) =>
                    dept.id !== undefined ? (
                      <SelectItem key={dept.id} value={String(dept.id)}>
                        {dept.ten_don_vi}
                      </SelectItem>
                    ) : null
                  )}
                </SelectGroup>
              </SelectContent>
            </Select>

            <Button variant="outline" size="sm" onClick={handleResetFilters}>
              Đặt lại
            </Button>
          </div>
        </div>

        {statsQuery.isError ? (
          <div className="rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
            Không thể tải dữ liệu thống kê. Vui lòng bấm &ldquo;Làm mới&rdquo; để thử lại.
          </div>
        ) : null}

        {/* 4 KPI Summary Cards */}
        <StatisticsKpiCards
          summary={data?.summary}
          scopeDescription={scopeDescription}
          isLoading={isInitialLoading}
        />

        {/* Tab: Tổng quan */}
        <TabsContent value="overview" className="mt-0 flex flex-col gap-5">
          <MonthlyComparisonChart
            data={data?.monthlyTrend ?? EMPTY_MONTHLY}
            scopeLabel={yearScopeLabel}
            isLoading={isInitialLoading}
          />

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <IncomingStatusChart
              items={data?.incomingStatus ?? EMPTY_STATUS}
              isLoading={isInitialLoading}
            />
            <OutgoingStatusChart
              items={data?.outgoingStatus ?? EMPTY_STATUS}
              isLoading={isInitialLoading}
            />
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <DepartmentComparisonChart
              data={data?.byDepartment ?? EMPTY_DEPARTMENTS}
              isLoading={isInitialLoading}
            />
            <DocumentTypeComparisonChart
              data={data?.byDocumentType ?? EMPTY_TYPES}
              isLoading={isInitialLoading}
            />
          </div>
        </TabsContent>

        {/* Tab: Văn bản đến */}
        <TabsContent value="incoming" className="mt-0 flex flex-col gap-5">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <IncomingMonthlyChart
              data={data?.monthlyTrend ?? EMPTY_MONTHLY}
              scopeLabel={yearScopeLabel}
              isLoading={isInitialLoading}
            />
            <IncomingStatusChart
              items={data?.incomingStatus ?? EMPTY_STATUS}
              isLoading={isInitialLoading}
            />
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <IncomingDepartmentProgressChart
              data={data?.byDepartment ?? EMPTY_DEPARTMENTS}
              isLoading={isInitialLoading}
            />
            <IncomingDocumentTypeChart
              data={data?.byDocumentType ?? EMPTY_TYPES}
              isLoading={isInitialLoading}
            />
          </div>
        </TabsContent>

        {/* Tab: Văn bản đi */}
        <TabsContent value="outgoing" className="mt-0 flex flex-col gap-5">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <OutgoingMonthlyChart
              data={data?.monthlyTrend ?? EMPTY_MONTHLY}
              scopeLabel={yearScopeLabel}
              isLoading={isInitialLoading}
            />
            <OutgoingStatusChart
              items={data?.outgoingStatus ?? EMPTY_STATUS}
              isLoading={isInitialLoading}
            />
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <OutgoingDepartmentChart
              data={data?.byDepartment ?? EMPTY_DEPARTMENTS}
              isLoading={isInitialLoading}
            />
            <OutgoingDocumentTypeChart
              data={data?.byDocumentType ?? EMPTY_TYPES}
              isLoading={isInitialLoading}
            />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
