import { ipcMain } from 'electron'
import { IPC_CHANNELS } from '../../shared/constants'
import { DocumentListParams, OutgoingDocumentsData } from '../../shared/type'
import { getDb } from './db'

const documentFields = [
  'so_di',
  'loai_van_ban',
  'so_ky_hieu',
  'ngay_ban_hanh',
  'trich_yeu',
  'don_vi_chu_tri',
  'nguoi_ky',
  'kinh_gui',
  'noi_nhan',
  'do_khan',
  'do_mat',
  'hinh_thuc_gui',
  'link_file',
  'ngay_gui',
  'so_ban',
  'ghi_chu'
] as const

type DocumentField = (typeof documentFields)[number]

const searchableFields: ReadonlyArray<string> = documentFields

const dateFields = new Set<DocumentField>(['ngay_ban_hanh', 'ngay_gui'])
const numericFields = new Set<DocumentField>(['so_di', 'so_ban'])

function normalizeFieldValue(field: DocumentField, value: unknown): string | number | null {
  if (value === null || value === undefined) return null
  if (numericFields.has(field)) {
    if (value === '') return null
    const parsed = typeof value === 'number' ? value : Number(value)
    return Number.isNaN(parsed) ? null : parsed
  }
  if (dateFields.has(field)) {
    const str = String(value).trim()
    return str === '' ? null : str
  }
  const str = String(value).trim()
  return str === '' ? null : str
}

export function OutgoingDocumentsRepo(): void {
  ipcMain.handle(
    IPC_CHANNELS.OUTGOING_DOCUMENTS.GET_ALL,
    async (_, params?: DocumentListParams) => {
      try {
        const db = await getDb()
        const page = params?.page && params.page > 0 ? params.page : 1
        const limit = params?.limit && params.limit > 0 ? params.limit : 15
        const offset = (page - 1) * limit

        const conditions: string[] = []
        const filterParams: Array<string | number> = []

        const keyword = params?.keyword?.trim()
        if (keyword) {
          filterParams.push(`%${keyword}%`)
          const paramIdx = filterParams.length
          const keywordClause = `(${documentFields
            .map((column) => `CAST(${column} AS TEXT) ILIKE $${paramIdx}`)
            .join(' OR ')})`
          conditions.push(keywordClause)
        }

        for (const filter of params?.filters ?? []) {
          const rawValue = filter.value?.trim()
          if (!rawValue) continue

          if (filter.field === 'ngay_ban_hanh_year') {
            const year = Number(rawValue)
            if (Number.isInteger(year)) {
              filterParams.push(year)
              conditions.push(`EXTRACT(YEAR FROM ngay_ban_hanh) = $${filterParams.length}`)
            }
            continue
          }

          if (filter.field === 'ngay_ban_hanh_month') {
            const month = Number(rawValue)
            if (Number.isInteger(month) && month >= 1 && month <= 12) {
              filterParams.push(month)
              conditions.push(`EXTRACT(MONTH FROM ngay_ban_hanh) = $${filterParams.length}`)
            }
            continue
          }

          if (searchableFields.includes(filter.field)) {
            filterParams.push(`%${rawValue}%`)
            conditions.push(`CAST(${filter.field} AS TEXT) ILIKE $${filterParams.length}`)
          }
        }

        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''

        const countQuery = `SELECT COUNT(*)::int AS total FROM outgoing_documents ${whereClause}`
        const countRes = await db.query<{ total: number }>(countQuery, filterParams)
        const total = countRes.rows[0]?.total ?? 0

        const dataParams: Array<string | number> = [...filterParams, limit, offset]
        const dataQuery = `
          SELECT *
          FROM outgoing_documents
          ${whereClause}
          ORDER BY COALESCE(ngay_ban_hanh, created_at::date) DESC, id DESC
          LIMIT $${filterParams.length + 1} OFFSET $${filterParams.length + 2}
        `
        const dataRes = await db.query<OutgoingDocumentsData>(dataQuery, dataParams)

        return {
          data: dataRes.rows,
          pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit)
          }
        }
      } catch (error) {
        console.error('Lỗi lấy danh sách văn bản đi:', error)
        throw error
      }
    }
  )

  ipcMain.handle(IPC_CHANNELS.OUTGOING_DOCUMENTS.GET_ONE, async (_, id: number) => {
    try {
      const db = await getDb()
      const res = await db.query<OutgoingDocumentsData>(
        'SELECT * FROM outgoing_documents WHERE id = $1',
        [id]
      )
      return res.rows[0]
    } catch (error) {
      console.error('Lỗi lấy văn bản đi theo ID:', error)
      throw error
    }
  })

  ipcMain.handle(
    IPC_CHANNELS.OUTGOING_DOCUMENTS.CREATE,
    async (_, data: Omit<OutgoingDocumentsData, 'id' | 'created_at'>) => {
      try {
        const db = await getDb()
        const columns: DocumentField[] = [...documentFields]
        const values = columns.map((field) => normalizeFieldValue(field, data[field]))
        const placeholders = columns.map((_, idx) => `$${idx + 1}`).join(', ')

        const res = await db.query<OutgoingDocumentsData>(
          `INSERT INTO outgoing_documents (${columns.join(', ')})
           VALUES (${placeholders})
           RETURNING *`,
          values
        )
        return res.rows[0]
      } catch (error) {
        console.error('Lỗi tạo văn bản đi:', error)
        throw error
      }
    }
  )

  ipcMain.handle(
    IPC_CHANNELS.OUTGOING_DOCUMENTS.UPDATE,
    async (
      _,
      {
        id,
        data
      }: {
        id: number
        data: Partial<Omit<OutgoingDocumentsData, 'id' | 'created_at'>>
      }
    ) => {
      try {
        const db = await getDb()
        const entries = Object.entries(data).filter(
          ([field, value]) => documentFields.includes(field as DocumentField) && value !== undefined
        ) as Array<[DocumentField, unknown]>

        if (entries.length === 0) {
          const res = await db.query<OutgoingDocumentsData>(
            'SELECT * FROM outgoing_documents WHERE id = $1',
            [id]
          )
          return res.rows[0]
        }

        const setClause = entries.map(([field], idx) => `${field} = $${idx + 1}`).join(', ')
        const values: Array<string | number | null> = entries.map(([field, value]) =>
          normalizeFieldValue(field, value)
        )
        values.push(id)

        const res = await db.query<OutgoingDocumentsData>(
          `UPDATE outgoing_documents
           SET ${setClause}
           WHERE id = $${values.length}
           RETURNING *`,
          values
        )
        return res.rows[0]
      } catch (error) {
        console.error('Lỗi cập nhật văn bản đi:', error)
        throw error
      }
    }
  )

  ipcMain.handle(IPC_CHANNELS.OUTGOING_DOCUMENTS.DELETE_ONE, async (_, id: number) => {
    try {
      const db = await getDb()
      const res = await db.query('DELETE FROM outgoing_documents WHERE id = $1', [id])
      return { success: (res.affectedRows ?? 0) > 0, id }
    } catch (error) {
      console.error('Lỗi xóa văn bản đi:', error)
      throw error
    }
  })

  ipcMain.handle(IPC_CHANNELS.OUTGOING_DOCUMENTS.DELETE_MANY, async (_, ids: number[]) => {
    try {
      if (!ids.length) {
        return { success: false, count: 0 }
      }

      const db = await getDb()
      const res = await db.query('DELETE FROM outgoing_documents WHERE id = ANY($1::int[])', [ids])
      return { success: true, count: res.affectedRows ?? 0 }
    } catch (error) {
      console.error('Lỗi xóa nhiều văn bản đi:', error)
      throw error
    }
  })
}
