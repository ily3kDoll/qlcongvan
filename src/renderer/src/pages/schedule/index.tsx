import FullCalendar from '@fullcalendar/react'
import dayGridPlugin from '@fullcalendar/daygrid'
import interactionPlugin from '@fullcalendar/interaction'
import { useEffect, useMemo, useRef, useState } from 'react'
import viLocale from '@fullcalendar/core/locales/vi'
import {
  AllDayContentArg,
  DatesSetArg,
  DayHeaderContentArg,
  EventClickArg,
  EventContentArg,
  EventDropArg,
  EventInput,
  EventMountArg,
  SlotLabelContentArg
} from '@fullcalendar/core/index.js'
import { useIncomingDocuments } from '@/apis/incoming-documents'
import { useOutgoingDocuments } from '@/apis/outgoing-documents'

import { DocumentListParams, IncomingDocumentsData, OutgoingDocumentsData } from '@shared/type'
import { cn } from 'cn'
import { formatDate } from '@/lib/date'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { useDepartments } from '@/apis/department'
import { IncomingDocumentFormModal } from './incoming-document-edit-form'
import { OutgoingDocumentFormModal } from './outgoing-document-form-modal'

type DocumentCategory = 'incoming' | 'outgoing'

type IncomingStatusKey = 'unassigned' | 'in_progress' | 'due_soon' | 'overdue' | 'completed'
type OutgoingStatusKey = 'unnumbered' | 'unsent' | 'sent'

interface DocumentStatusInfo {
  key: IncomingStatusKey | OutgoingStatusKey
  label: string
  eventClassName: string
}

type SelectedCalendarDocument =
  | { docType: 'incoming'; document: IncomingDocumentsData }
  | { docType: 'outgoing'; document: OutgoingDocumentsData }

interface ScheduleEventExtendedProps {
  docType: DocumentCategory
  status: DocumentStatusInfo
  rawDoc: IncomingDocumentsData | OutgoingDocumentsData
  // Incoming
  so_den?: number
  han_xu_ly?: string | Date | null
  ngay_hoan_thanh?: string | Date | null
  // Outgoing
  so_di?: number
  so_ky_hieu?: string | null
  noi_nhan?: string | null
  ngay_gui?: string | Date | null
}

const INCOMING_STATUS_STYLE_MAP: Record<IncomingStatusKey, string> = {
  unassigned: 'bg-slate-600 text-white hover:bg-slate-700',
  in_progress: 'bg-blue-600 text-white hover:bg-blue-700',
  due_soon: 'bg-amber-600 text-white hover:bg-amber-700',
  overdue: 'bg-red-600 text-white hover:bg-red-700',
  completed: 'bg-emerald-600 text-white hover:bg-emerald-700'
}

const OUTGOING_STATUS_STYLE_MAP: Record<OutgoingStatusKey, string> = {
  unnumbered: 'bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200',
  unsent: 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100',
  sent: 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
}

const MONTHS = Array.from({ length: 12 }, (_, idx) => ({
  value: String(idx + 1),
  label: `Tháng ${idx + 1}`
}))

const CURRENT_YEAR = new Date().getFullYear()
const YEARS = Array.from({ length: 8 }, (_, idx) => String(CURRENT_YEAR - 5 + idx))

const getIncomingDocumentStatus = (doc: Partial<IncomingDocumentsData>): DocumentStatusInfo => {
  if (!doc.department_id && !doc.people_id) {
    return {
      key: 'unassigned',
      label: 'Chưa giao',
      eventClassName: INCOMING_STATUS_STYLE_MAP.unassigned
    }
  }

  if (doc.ngay_hoan_thanh) {
    return {
      key: 'completed',
      label: 'Đã xong',
      eventClassName: INCOMING_STATUS_STYLE_MAP.completed
    }
  }

  if (!doc.han_xu_ly) {
    return {
      key: 'in_progress',
      label: 'Đang xử lý',
      eventClassName: INCOMING_STATUS_STYLE_MAP.in_progress
    }
  }

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const deadline = new Date(doc.han_xu_ly)
  deadline.setHours(0, 0, 0, 0)

  const diffDays = Math.ceil((deadline.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))

  if (diffDays < 0) {
    return {
      key: 'overdue',
      label: `Quá hạn ${Math.abs(diffDays)} ngày`,
      eventClassName: INCOMING_STATUS_STYLE_MAP.overdue
    }
  }

  if (diffDays <= 3) {
    return {
      key: 'due_soon',
      label: `Còn ${diffDays} ngày`,
      eventClassName: INCOMING_STATUS_STYLE_MAP.due_soon
    }
  }

  return {
    key: 'in_progress',
    label: `Còn ${diffDays} ngày`,
    eventClassName: INCOMING_STATUS_STYLE_MAP.in_progress
  }
}

const getOutgoingDocumentStatus = (doc: Partial<OutgoingDocumentsData>): DocumentStatusInfo => {
  if (!doc.so_ky_hieu?.trim()) {
    return {
      key: 'unnumbered',
      label: 'Chưa cấp số',
      eventClassName: OUTGOING_STATUS_STYLE_MAP.unnumbered
    }
  }

  if (!doc.ngay_gui) {
    return {
      key: 'unsent',
      label: 'Chưa gửi',
      eventClassName: OUTGOING_STATUS_STYLE_MAP.unsent
    }
  }

  return {
    key: 'sent',
    label: 'Đã gửi',
    eventClassName: OUTGOING_STATUS_STYLE_MAP.sent
  }
}

export function Schedule(): React.JSX.Element {
  const calendarRef = useRef<FullCalendar>(null)
  const [, setCalendarTitle] = useState<string>('')

  // Filter states
  const [docType, setDocType] = useState<DocumentCategory>('incoming')
  const [selectedMonth, setSelectedMonth] = useState<string>('all')
  const [selectedYear, setSelectedYear] = useState<string>(String(CURRENT_YEAR))
  const [selectedDepartmentId, setSelectedDepartmentId] = useState<string>('all')

  // State cho Dialog chi tiết / chỉnh sửa
  const [selectedDoc, setSelectedDoc] = useState<SelectedCalendarDocument | null>(null)

  const { data: departmentsRes } = useDepartments({ page: 1, limit: 1000 })
  const departments = departmentsRes?.data ?? []

  const buildParams = (dateField: 'ngay_den' | 'ngay_ban_hanh'): DocumentListParams => {
    const filters: Array<{ field: string; value: string }> = []

    if (selectedYear !== 'all') {
      filters.push({ field: `${dateField}_year`, value: selectedYear })
    }

    if (selectedMonth !== 'all') {
      filters.push({ field: `${dateField}_month`, value: selectedMonth })
    }

    if (selectedDepartmentId !== 'all') {
      filters.push({ field: 'department_id', value: selectedDepartmentId })
    }

    return {
      limit: 500,
      filters: filters.length > 0 ? filters : undefined
    }
  }

  const incomingParams = useMemo(
    () => buildParams('ngay_den'),
    [selectedYear, selectedMonth, selectedDepartmentId]
  )

  const outgoingParams = useMemo(
    () => buildParams('ngay_ban_hanh'),
    [selectedYear, selectedMonth, selectedDepartmentId]
  )

  const { data: incomingDocuments } = useIncomingDocuments(incomingParams)
  const { data: outgoingDocuments } = useOutgoingDocuments(outgoingParams)

  useEffect(() => {
    const calendarApi = calendarRef.current?.getApi()
    if (!calendarApi) return

    const currentDate = calendarApi.getDate()
    const targetYear = selectedYear === 'all' ? currentDate.getFullYear() : Number(selectedYear)
    const targetMonthIndex =
      selectedMonth === 'all' ? currentDate.getMonth() : Number(selectedMonth) - 1

    calendarApi.gotoDate(new Date(targetYear, targetMonthIndex, 1))
  }, [selectedMonth, selectedYear])

  const events = useMemo<EventInput[]>(() => {
    if (docType === 'incoming') {
      const list = incomingDocuments?.data ?? []
      return list
        .filter((indoc) => Boolean(indoc?.ngay_den))
        .map((indoc) => {
          const status = getIncomingDocumentStatus(indoc)
          return {
            id: `incoming-${indoc.id}`,
            title: indoc.trich_yeu?.trim() || indoc.so_ky_hieu_goc || `Số đến #${indoc.so_den}`,
            start: indoc.ngay_den,
            allDay: true,
            extendedProps: {
              docType: 'incoming',
              rawDoc: indoc,
              so_den: indoc.so_den,
              han_xu_ly: indoc.han_xu_ly,
              ngay_hoan_thanh: indoc.ngay_hoan_thanh,
              status
            } satisfies ScheduleEventExtendedProps
          }
        })
    }

    const list = (outgoingDocuments?.data ?? []) as OutgoingDocumentsData[]
    return list
      .filter((outdoc) => Boolean(outdoc?.ngay_ban_hanh))
      .map((outdoc) => {
        const status = getOutgoingDocumentStatus(outdoc)
        return {
          id: `outgoing-${outdoc.id}`,
          title: outdoc.trich_yeu?.trim() || outdoc.so_ky_hieu || `Số đi #${outdoc.so_di}`,
          start: outdoc.ngay_ban_hanh,
          allDay: true,
          extendedProps: {
            docType: 'outgoing',
            rawDoc: outdoc,
            so_di: outdoc.so_di,
            so_ky_hieu: outdoc.so_ky_hieu,
            noi_nhan: outdoc.noi_nhan,
            ngay_gui: outdoc.ngay_gui,
            status
          } satisfies ScheduleEventExtendedProps
        }
      })
  }, [docType, incomingDocuments?.data, outgoingDocuments?.data])

  const handleResetFilters = (): void => {
    setSelectedMonth('all')
    setSelectedYear(String(CURRENT_YEAR))
    setSelectedDepartmentId('all')
  }

  const handleEventClick = (info: EventClickArg): void => {
    const props = info.event.extendedProps as ScheduleEventExtendedProps
    if (!props?.rawDoc) return

    if (props.docType === 'incoming') {
      setSelectedDoc({
        docType: 'incoming',
        document: props.rawDoc as IncomingDocumentsData
      })
    } else {
      setSelectedDoc({
        docType: 'outgoing',
        document: props.rawDoc as OutgoingDocumentsData
      })
    }
  }

  const handleDatesSet = (dateInfo: DatesSetArg): void => {
    setCalendarTitle(dateInfo.view.title)
    const dayEl = document.querySelectorAll('.fc-daygrid-day')
    if (dateInfo.view.type === 'timeGridWeek') {
      dayEl.forEach((el) => el.classList.add('bg-accent'))
    } else {
      dayEl.forEach((el) => el.classList.remove('bg-accent'))
    }
  }

  const handleEventDrop = async (_info: EventDropArg) => {}

  return (
    <div className="mx-auto w-full max-w-7xl space-y-4">
      {/* Thanh bộ lọc */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-3">
        <Tabs value={docType} onValueChange={(value) => setDocType(value as DocumentCategory)}>
          <TabsList>
            <TabsTrigger value="incoming">Văn bản đến</TabsTrigger>
            <TabsTrigger value="outgoing">Văn bản đi</TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex flex-wrap items-center gap-2">
          <Select value={selectedMonth} onValueChange={setSelectedMonth}>
            <SelectTrigger className="w-[145px]">
              <SelectValue placeholder="Chọn tháng" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tất cả tháng</SelectItem>
              {MONTHS.map((m) => (
                <SelectItem key={m.value} value={m.value}>
                  {m.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={selectedYear} onValueChange={setSelectedYear}>
            <SelectTrigger className="w-[125px]">
              <SelectValue placeholder="Chọn năm" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tất cả năm</SelectItem>
              {YEARS.map((year) => (
                <SelectItem key={year} value={year}>
                  Năm {year}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={selectedDepartmentId} onValueChange={setSelectedDepartmentId}>
            <SelectTrigger className="w-[210px]">
              <SelectValue placeholder="Đơn vị chủ trì" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tất cả đơn vị</SelectItem>
              {departments.map((dept) => (
                <SelectItem key={dept.id} value={String(dept.id)}>
                  {dept.ten_don_vi}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button variant="outline" size="sm" onClick={handleResetFilters}>
            Đặt lại
          </Button>
        </div>
      </div>

      {/* Chú thích màu trạng thái */}
      {docType === 'incoming' ? (
        <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-slate-600" />
            Chưa giao
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-blue-600" />
            Đang xử lý
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-600" />
            Sắp tới hạn
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-red-600" />
            Quá hạn
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
            Đã xong
          </span>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full border border-slate-300 bg-slate-100" />
            Chưa cấp số
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full border border-amber-300 bg-amber-50" />
            Chưa gửi
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full border border-emerald-300 bg-emerald-50" />
            Đã gửi
          </span>
        </div>
      )}

      <FullCalendar
        ref={calendarRef}
        locale={viLocale}
        plugins={[dayGridPlugin, interactionPlugin]}
        initialView="dayGridMonth"
        events={events}
        stickyHeaderDates={true}
        headerToolbar={false}
        editable={true}
        droppable={true}
        height="auto"
        datesSet={handleDatesSet}
        eventClick={handleEventClick}
        eventDrop={handleEventDrop}
        eventResize={() => {}}
        longPressDelay={1000}
        eventLongPressDelay={1000}
        selectLongPressDelay={1000}
        dayCellDidMount={(info) => {
          if (info.isToday) {
            info.el.classList.add('bg-transparent!')
          }
        }}
        allDayContent={(arg: AllDayContentArg) => (
          <span className="text-xs text-muted-foreground">{arg.text}</span>
        )}
        dayHeaderContent={(arg: DayHeaderContentArg) => {
          const isToday = arg.isToday
          return (
            <div className="flex gap-1 text-center">
              <span className={cn('text-xs', !isToday && 'text-muted-foreground')}>
                {arg.text.split(' ')[0]} {arg.date.getDate()}
              </span>
            </div>
          )
        }}
        slotLabelContent={(arg: SlotLabelContentArg) => (
          <span className="text-xs text-muted-foreground">{arg.text}</span>
        )}
        eventBackgroundColor="transparent"
        eventBorderColor="transparent"
        eventDidMount={(arg: EventMountArg) => {
          arg.el.classList.add('shadow-none!')
        }}
        eventContent={(arg: EventContentArg) => {
          const viewType = arg.view.type
          const props = arg.event.extendedProps as ScheduleEventExtendedProps
          const status = props.status

          if (props.docType === 'outgoing') {
            const prefix = props.so_ky_hieu?.trim()
              ? props.so_ky_hieu
              : props.so_di
                ? `#${props.so_di}`
                : ''

            return (
              <div
                className={cn(
                  'relative flex h-full cursor-pointer flex-col gap-0.5 overflow-hidden rounded-sm px-1.5 py-1 text-xs transition-colors',
                  viewType === 'dayGridMonth' && 'w-full',
                  status?.eventClassName ?? OUTGOING_STATUS_STYLE_MAP.unnumbered
                )}
                title={`${prefix ? `${prefix} - ` : ''}${arg.event.title} (${status?.label})`}
              >
                <div className="flex items-center justify-between gap-1 font-medium">
                  <span className="truncate">
                    {prefix ? `${prefix} ` : ''}
                    {arg.event.title}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-1 text-[11px] opacity-90">
                  <span className="truncate">{status?.label}</span>
                  {props.noi_nhan && <span className="max-w-[55%] truncate">{props.noi_nhan}</span>}
                </div>
              </div>
            )
          }

          const formattedHanXuLy = formatDate(props.han_xu_ly)

          return (
            <div
              className={cn(
                'relative flex h-full cursor-pointer flex-col gap-0.5 overflow-hidden rounded-sm px-1.5 py-1 text-xs transition-colors',
                viewType === 'dayGridMonth' && 'w-full',
                status?.eventClassName ?? INCOMING_STATUS_STYLE_MAP.unassigned
              )}
              title={`${arg.event.title}${status ? ` - ${status.label}` : ''}`}
            >
              <div className="flex items-center justify-between gap-1 font-medium">
                <span className="truncate">
                  {props.so_den ? `#${props.so_den} ` : ''}
                  {arg.event.title}
                </span>
              </div>
              <div className="flex items-center justify-between gap-1 text-[11px] opacity-90">
                <span className="truncate">{status?.label}</span>
                {formattedHanXuLy && <span className="shrink-0">Hạn: {formattedHanXuLy}</span>}
              </div>
            </div>
          )
        }}
      />

      {/* Dialog chi tiết & chỉnh sửa văn bản */}
      <Dialog
        open={Boolean(selectedDoc)}
        onOpenChange={(open) => {
          if (!open) setSelectedDoc(null)
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>
              {selectedDoc?.docType === 'incoming'
                ? `Chi tiết văn bản đến #${selectedDoc.document.so_den}`
                : selectedDoc?.docType === 'outgoing'
                  ? `Chi tiết văn bản đi #${selectedDoc.document.so_di}`
                  : ''}
            </DialogTitle>
            <DialogDescription>
              Chỉnh sửa thông tin văn bản và nhấn Lưu thay đổi để cập nhật.
            </DialogDescription>
          </DialogHeader>

          {selectedDoc?.docType === 'incoming' && (
            <IncomingDocumentFormModal
              open={selectedDoc?.docType === 'incoming'}
              onOpenChange={(open) => {
                if (!open) setSelectedDoc(null)
              }}
              document={selectedDoc?.docType === 'incoming' ? selectedDoc.document : null}
            />
          )}

          {selectedDoc?.docType === 'outgoing' && (
            <OutgoingDocumentFormModal
              open={selectedDoc?.docType === 'outgoing'}
              onOpenChange={(open) => {
                if (!open) setSelectedDoc(null)
              }}
              document={selectedDoc?.docType === 'outgoing' ? selectedDoc.document : null}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
