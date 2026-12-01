import { ipcMain } from 'electron'
import { IPC_CHANNELS } from '../../shared/constants'
import { DocumentListParams, IncomingDocumentsData } from '../../shared/type'
import { getDb } from './db'

const searchableFields = [
  'so_den',
  'ngay_den',
  'so_ky_hieu_goc',
  'ngay_van_ban',
  'trich_yeu',
  'y_kien',
  'han_xu_ly',
  'ngay_hoan_thanh',
  'ghi_chu'
]

const documentFields = [
  'so_den',
  'ngay_den',
  'partner_id',
  'so_ky_hieu_goc',
  'ngay_van_ban',
  'type_id',
  'trich_yeu',
  'urgency_id',
  'confidentiality_id',
  'delivery_id',
  'requirement_id',
  'y_kien',
  'department_id',
  'people_id',
  'han_xu_ly',
  'ngay_hoan_thanh',
  'ghi_chu'
] as const

type DocumentField = (typeof documentFields)[number]

export function IncomingDocumentsRepo(): void {
  ipcMain.handle(
    IPC_CHANNELS.INCOMING_DOCUMENTS.GET_ALL,
    async (_, params?: DocumentListParams) => {
      try {
        const db = await getDb()
        const page = params?.page && params.page > 0 ? params.page : 1
        const limit = params?.limit && params.limit > 0 ? params.limit : 15
        const offset = (page - 1) * limit

        const baseJoins = `
          FROM incoming_documents d
          LEFT JOIN partners p ON p.id = d.partner_id
          LEFT JOIN document_types t ON t.id = d.type_id
          LEFT JOIN urgency_levels u ON u.id = d.urgency_id
          LEFT JOIN confidentiality_levels c ON c.id = d.confidentiality_id
          LEFT JOIN delivery_methods dl ON dl.id = d.delivery_id
          LEFT JOIN requirement r ON r.id = d.requirement_id
          LEFT JOIN departments dep ON dep.id = d.department_id
          LEFT JOIN people pe ON pe.id = d.people_id
        `

        const conditions: string[] = []
        const filterParams: string[] = []

        const keyword = params?.keyword?.trim()
        if (keyword) {
          const searchColumns = [
            'd.so_den',
            'd.ngay_den',
            'd.so_ky_hieu_goc',
            'd.ngay_van_ban',
            'd.trich_yeu',
            'd.y_kien',
            'd.han_xu_ly',
            'd.ngay_hoan_thanh',
            'd.ghi_chu',
            'p.ten',
            't.ten_loai',
            'dep.ten_don_vi',
            'pe.ho_ten'
          ]
          filterParams.push(`%${keyword}%`)
          const paramIdx = filterParams.length
          const keywordClause = `(${searchColumns
            .map((column) => `CAST(${column} AS TEXT) ILIKE $${paramIdx}`)
            .join(' OR ')})`
          conditions.push(keywordClause)
        }

        for (const filter of params?.filters ?? []) {
          if (searchableFields.includes(filter.field) && filter.value) {
            filterParams.push(`%${filter.value}%`)
            conditions.push(`CAST(d.${filter.field} AS TEXT) ILIKE $${filterParams.length}`)
          }
        }

        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''

        const countJoins = keyword
          ? `
            FROM incoming_documents d
            LEFT JOIN partners p ON p.id = d.partner_id
            LEFT JOIN document_types t ON t.id = d.type_id
            LEFT JOIN departments dep ON dep.id = d.department_id
            LEFT JOIN people pe ON pe.id = d.people_id
          `
          : 'FROM incoming_documents d'

        const countQuery = `SELECT COUNT(*)::int AS total ${countJoins} ${whereClause}`
        const countRes = await db.query<{ total: number }>(countQuery, filterParams)
        const total = countRes.rows[0]?.total ?? 0

        const dataParams: Array<string | number> = [...filterParams, limit, offset]
        const dataQuery = `
          SELECT d.*, p.ten AS partner_name, t.ten_loai AS type_name,
            u.do_khan AS urgency_name, c.do_mat AS confidentiality_name,
            dl.hinh_thuc AS delivery_name, r.ten AS requirement_name,
            dep.ten_don_vi AS department_name, pe.ho_ten AS people_name
          ${baseJoins}
          ${whereClause}
          ORDER BY d.ngay_den DESC, d.id DESC
          LIMIT $${filterParams.length + 1} OFFSET $${filterParams.length + 2}
        `
        const dataRes = await db.query<IncomingDocumentsData>(dataQuery, dataParams)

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
        console.error('Lỗi lấy danh sách văn bản đến:', error)
        throw error
      }
    }
  )

  ipcMain.handle(IPC_CHANNELS.INCOMING_DOCUMENTS.GET_ONE, async (_, id: number) => {
    try {
      const db = await getDb()
      const res = await db.query<IncomingDocumentsData>(
        'SELECT * FROM incoming_documents WHERE id = $1',
        [id]
      )
      return res.rows[0]
    } catch (error) {
      console.error('Lỗi lấy văn bản đến theo ID:', error)
      throw error
    }
  })

  ipcMain.handle(
    IPC_CHANNELS.INCOMING_DOCUMENTS.CREATE,
    async (_, data: Omit<IncomingDocumentsData, 'id' | 'created_at'>) => {
      try {
        const db = await getDb()
        const columns: DocumentField[] = [...documentFields]
        const values = columns.map((field) => data[field] ?? null)
        const placeholders = columns.map((_, idx) => `$${idx + 1}`).join(', ')

        const res = await db.query<IncomingDocumentsData>(
          `INSERT INTO incoming_documents (${columns.join(', ')})
           VALUES (${placeholders})
           RETURNING *`,
          values
        )
        return res.rows[0]
      } catch (error) {
        console.error('Lỗi tạo văn bản đến:', error)
        throw error
      }
    }
  )

  ipcMain.handle(
    IPC_CHANNELS.INCOMING_DOCUMENTS.UPDATE,
    async (
      _,
      {
        id,
        data
      }: {
        id: number
        data: Partial<Omit<IncomingDocumentsData, 'id' | 'created_at'>>
      }
    ) => {
      try {
        const db = await getDb()
        const entries = Object.entries(data).filter(
          ([field, value]) => documentFields.includes(field as DocumentField) && value !== undefined
        )
        if (entries.length === 0) {
          const res = await db.query<IncomingDocumentsData>(
            'SELECT * FROM incoming_documents WHERE id = $1',
            [id]
          )
          return res.rows[0]
        }

        const setClause = entries.map(([field], idx) => `${field} = $${idx + 1}`).join(', ')
        const values = entries.map(([, value]) => value ?? null)
        values.push(id)

        const res = await db.query<IncomingDocumentsData>(
          `UPDATE incoming_documents
           SET ${setClause}
           WHERE id = $${values.length}
           RETURNING *`,
          values
        )
        return res.rows[0]
      } catch (error) {
        console.error('Lỗi cập nhật văn bản đến:', error)
        throw error
      }
    }
  )

  ipcMain.handle(IPC_CHANNELS.INCOMING_DOCUMENTS.DELETE_ONE, async (_, id: number) => {
    try {
      const db = await getDb()
      const res = await db.query('DELETE FROM incoming_documents WHERE id = $1', [id])
      return { success: (res.affectedRows ?? 0) > 0, id }
    } catch (error) {
      console.error('Lỗi xóa văn bản đến:', error)
      throw error
    }
  })

  ipcMain.handle(IPC_CHANNELS.INCOMING_DOCUMENTS.DELETE_MANY, async (_, ids: number[]) => {
    try {
      if (!ids.length) {
        return { success: false, count: 0 }
      }

      const db = await getDb()
      const res = await db.query('DELETE FROM incoming_documents WHERE id = ANY($1::int[])', [ids])
      return { success: true, count: res.affectedRows ?? 0 }
    } catch (error) {
      console.error('Lỗi xóa nhiều văn bản đến:', error)
      throw error
    }
  })
}
