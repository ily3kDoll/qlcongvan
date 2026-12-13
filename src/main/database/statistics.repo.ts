import { ipcMain } from 'electron'
import { IPC_CHANNELS } from '../../shared/constants'
import {
  DepartmentDocumentStat,
  DocumentStatisticsData,
  DocumentStatisticsParams,
  DocumentTypeStat,
  MonthlyDocumentStat
} from '../../shared/type'
import { getDb } from './db'

function buildFilterClause(
  dateExpr: string,
  params?: DocumentStatisticsParams
): { whereClause: string; values: number[] } {
  const conditions: string[] = []
  const values: number[] = []

  if (typeof params?.year === 'number' && Number.isInteger(params.year)) {
    values.push(params.year)
    conditions.push(`EXTRACT(YEAR FROM ${dateExpr})::int = $${values.length}`)
  }

  if (typeof params?.departmentId === 'number' && Number.isInteger(params.departmentId)) {
    values.push(params.departmentId)
    conditions.push(`d.department_id = $${values.length}`)
  }

  return {
    whereClause: conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '',
    values
  }
}

export function StatisticsRepo(): void {
  ipcMain.handle(
    IPC_CHANNELS.STATISTICS.GET_OVERVIEW,
    async (_, params?: DocumentStatisticsParams): Promise<DocumentStatisticsData> => {
      try {
        const db = await getDb()

        const incomingDateExpr = 'COALESCE(d.ngay_den, d.created_at::date)'
        const outgoingDateExpr = 'COALESCE(d.ngay_ban_hanh, d.created_at::date)'

        const incomingFilter = buildFilterClause(incomingDateExpr, params)
        const outgoingFilter = buildFilterClause(outgoingDateExpr, params)

        const [
          yearsRes,
          incomingSummaryRes,
          outgoingSummaryRes,
          incomingMonthlyRes,
          outgoingMonthlyRes,
          incomingByDeptRes,
          outgoingByDeptRes,
          incomingByTypeRes,
          outgoingByTypeRes
        ] = await Promise.all([
          db.query<{ year: number }>(`
            SELECT DISTINCT EXTRACT(YEAR FROM doc_date)::int AS year
            FROM (
              SELECT COALESCE(ngay_den, created_at::date) AS doc_date FROM incoming_documents
              UNION ALL
              SELECT COALESCE(ngay_ban_hanh, created_at::date) AS doc_date FROM outgoing_documents
            ) years
            WHERE doc_date IS NOT NULL
            ORDER BY year DESC
          `),

          db.query<{
            total: number
            unassigned: number
            completed: number
            overdue: number
            due_soon: number
            in_progress: number
          }>(
            `
            SELECT
              COUNT(*)::int AS total,
              COUNT(*) FILTER (WHERE d.department_id IS NULL AND d.people_id IS NULL)::int AS unassigned,
              COUNT(*) FILTER (
                WHERE (d.department_id IS NOT NULL OR d.people_id IS NOT NULL)
                  AND d.ngay_hoan_thanh IS NOT NULL
              )::int AS completed,
              COUNT(*) FILTER (
                WHERE (d.department_id IS NOT NULL OR d.people_id IS NOT NULL)
                  AND d.ngay_hoan_thanh IS NULL
                  AND d.han_xu_ly IS NOT NULL
                  AND d.han_xu_ly < CURRENT_DATE
              )::int AS overdue,
              COUNT(*) FILTER (
                WHERE (d.department_id IS NOT NULL OR d.people_id IS NOT NULL)
                  AND d.ngay_hoan_thanh IS NULL
                  AND d.han_xu_ly IS NOT NULL
                  AND (d.han_xu_ly - CURRENT_DATE) BETWEEN 0 AND 3
              )::int AS due_soon,
              COUNT(*) FILTER (
                WHERE (d.department_id IS NOT NULL OR d.people_id IS NOT NULL)
                  AND d.ngay_hoan_thanh IS NULL
                  AND (d.han_xu_ly IS NULL OR (d.han_xu_ly - CURRENT_DATE) > 3)
              )::int AS in_progress
            FROM incoming_documents d
            ${incomingFilter.whereClause}
            `,
            incomingFilter.values
          ),

          db.query<{
            total: number
            unnumbered: number
            unsent: number
            sent: number
          }>(
            `
            SELECT
              COUNT(*)::int AS total,
              COUNT(*) FILTER (WHERE d.so_ky_hieu IS NULL OR TRIM(d.so_ky_hieu) = '')::int AS unnumbered,
              COUNT(*) FILTER (
                WHERE d.so_ky_hieu IS NOT NULL AND TRIM(d.so_ky_hieu) <> ''
                  AND d.ngay_gui IS NULL
              )::int AS unsent,
              COUNT(*) FILTER (
                WHERE d.so_ky_hieu IS NOT NULL AND TRIM(d.so_ky_hieu) <> ''
                  AND d.ngay_gui IS NOT NULL
              )::int AS sent
            FROM outgoing_documents d
            ${outgoingFilter.whereClause}
            `,
            outgoingFilter.values
          ),

          db.query<{ month: number; count: number }>(
            `
            SELECT
              EXTRACT(MONTH FROM ${incomingDateExpr})::int AS month,
              COUNT(*)::int AS count
            FROM incoming_documents d
            ${incomingFilter.whereClause}
            GROUP BY month
            `,
            incomingFilter.values
          ),

          db.query<{ month: number; count: number }>(
            `
            SELECT
              EXTRACT(MONTH FROM ${outgoingDateExpr})::int AS month,
              COUNT(*)::int AS count
            FROM outgoing_documents d
            ${outgoingFilter.whereClause}
            GROUP BY month
            `,
            outgoingFilter.values
          ),

          db.query<{
            department_id: number | null
            name: string
            count: number
            overdue: number
            completed: number
          }>(
            `
            SELECT
              d.department_id,
              COALESCE(dep.ten_don_vi, 'Chưa phân đơn vị') AS name,
              COUNT(*)::int AS count,
              COUNT(*) FILTER (
                WHERE (d.department_id IS NOT NULL OR d.people_id IS NOT NULL)
                  AND d.ngay_hoan_thanh IS NULL
                  AND d.han_xu_ly IS NOT NULL
                  AND d.han_xu_ly < CURRENT_DATE
              )::int AS overdue,
              COUNT(*) FILTER (
                WHERE (d.department_id IS NOT NULL OR d.people_id IS NOT NULL)
                  AND d.ngay_hoan_thanh IS NOT NULL
              )::int AS completed
            FROM incoming_documents d
            LEFT JOIN departments dep ON dep.id = d.department_id
            ${incomingFilter.whereClause}
            GROUP BY d.department_id, dep.ten_don_vi
            `,
            incomingFilter.values
          ),

          db.query<{
            department_id: number | null
            name: string
            count: number
          }>(
            `
            SELECT
              d.department_id,
              COALESCE(dep.ten_don_vi, 'Chưa phân đơn vị') AS name,
              COUNT(*)::int AS count
            FROM outgoing_documents d
            LEFT JOIN departments dep ON dep.id = d.department_id
            ${outgoingFilter.whereClause}
            GROUP BY d.department_id, dep.ten_don_vi
            `,
            outgoingFilter.values
          ),

          db.query<{
            type_id: number | null
            name: string
            count: number
          }>(
            `
            SELECT
              d.type_id,
              COALESCE(t.ten_loai, 'Chưa phân loại') AS name,
              COUNT(*)::int AS count
            FROM incoming_documents d
            LEFT JOIN document_types t ON t.id = d.type_id
            ${incomingFilter.whereClause}
            GROUP BY d.type_id, t.ten_loai
            `,
            incomingFilter.values
          ),

          db.query<{
            type_id: number | null
            name: string
            count: number
          }>(
            `
            SELECT
              d.type_id,
              COALESCE(t.ten_loai, 'Chưa phân loại') AS name,
              COUNT(*)::int AS count
            FROM outgoing_documents d
            LEFT JOIN document_types t ON t.id = d.type_id
            ${outgoingFilter.whereClause}
            GROUP BY d.type_id, t.ten_loai
            `,
            outgoingFilter.values
          )
        ])

        const incomingSummary = incomingSummaryRes.rows[0] ?? {
          total: 0,
          unassigned: 0,
          completed: 0,
          overdue: 0,
          due_soon: 0,
          in_progress: 0
        }

        const outgoingSummary = outgoingSummaryRes.rows[0] ?? {
          total: 0,
          unnumbered: 0,
          unsent: 0,
          sent: 0
        }

        const incomingByMonth = new Map<number, number>()
        for (const row of incomingMonthlyRes.rows) {
          if (typeof row.month === 'number') incomingByMonth.set(row.month, row.count)
        }
        const outgoingByMonth = new Map<number, number>()
        for (const row of outgoingMonthlyRes.rows) {
          if (typeof row.month === 'number') outgoingByMonth.set(row.month, row.count)
        }

        const monthlyTrend: MonthlyDocumentStat[] = Array.from({ length: 12 }, (_, idx) => {
          const month = idx + 1
          return {
            month,
            label: `T${month}`,
            incoming: incomingByMonth.get(month) ?? 0,
            outgoing: outgoingByMonth.get(month) ?? 0
          }
        })

        const departmentMap = new Map<string, DepartmentDocumentStat>()
        for (const row of incomingByDeptRes.rows) {
          const key = row.department_id !== null ? `id:${row.department_id}` : 'none'
          departmentMap.set(key, {
            departmentId: row.department_id,
            name: row.name,
            incoming: row.count,
            outgoing: 0,
            total: row.count,
            overdue: row.overdue,
            completed: row.completed
          })
        }
        for (const row of outgoingByDeptRes.rows) {
          const key = row.department_id !== null ? `id:${row.department_id}` : 'none'
          const existing = departmentMap.get(key)
          if (existing) {
            existing.outgoing = row.count
            existing.total += row.count
          } else {
            departmentMap.set(key, {
              departmentId: row.department_id,
              name: row.name,
              incoming: 0,
              outgoing: row.count,
              total: row.count,
              overdue: 0,
              completed: 0
            })
          }
        }
        const byDepartment = Array.from(departmentMap.values())
          .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name, 'vi'))
          .slice(0, 10)

        const typeMap = new Map<string, DocumentTypeStat>()
        for (const row of incomingByTypeRes.rows) {
          const key = row.type_id !== null ? `id:${row.type_id}` : 'none'
          typeMap.set(key, {
            typeId: row.type_id,
            name: row.name,
            incoming: row.count,
            outgoing: 0,
            total: row.count
          })
        }
        for (const row of outgoingByTypeRes.rows) {
          const key = row.type_id !== null ? `id:${row.type_id}` : 'none'
          const existing = typeMap.get(key)
          if (existing) {
            existing.outgoing = row.count
            existing.total += row.count
          } else {
            typeMap.set(key, {
              typeId: row.type_id,
              name: row.name,
              incoming: 0,
              outgoing: row.count,
              total: row.count
            })
          }
        }
        const byDocumentType = Array.from(typeMap.values())
          .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name, 'vi'))
          .slice(0, 10)

        const currentYear = new Date().getFullYear()
        const yearSet = new Set<number>([currentYear])
        for (const row of yearsRes.rows) {
          if (typeof row.year === 'number' && Number.isInteger(row.year)) {
            yearSet.add(row.year)
          }
        }
        const availableYears = Array.from(yearSet).sort((a, b) => b - a)

        return {
          availableYears,
          summary: {
            totalIncoming: incomingSummary.total,
            totalOutgoing: outgoingSummary.total,
            incomingCompleted: incomingSummary.completed,
            incomingOverdue: incomingSummary.overdue,
            incomingDueSoon: incomingSummary.due_soon,
            incomingInProgress: incomingSummary.in_progress,
            incomingUnassigned: incomingSummary.unassigned,
            outgoingSent: outgoingSummary.sent,
            outgoingUnsent: outgoingSummary.unsent,
            outgoingUnnumbered: outgoingSummary.unnumbered
          },
          monthlyTrend,
          incomingStatus: [
            { key: 'unassigned', label: 'Chưa giao', count: incomingSummary.unassigned },
            { key: 'in_progress', label: 'Đang xử lý', count: incomingSummary.in_progress },
            { key: 'due_soon', label: 'Sắp tới hạn', count: incomingSummary.due_soon },
            { key: 'overdue', label: 'Quá hạn', count: incomingSummary.overdue },
            { key: 'completed', label: 'Đã xong', count: incomingSummary.completed }
          ],
          outgoingStatus: [
            { key: 'unnumbered', label: 'Chưa cấp số', count: outgoingSummary.unnumbered },
            { key: 'unsent', label: 'Chưa gửi', count: outgoingSummary.unsent },
            { key: 'sent', label: 'Đã gửi', count: outgoingSummary.sent }
          ],
          byDepartment,
          byDocumentType
        }
      } catch (error) {
        console.error('Lỗi tổng hợp thống kê văn bản:', error)
        throw error
      }
    }
  )
}
