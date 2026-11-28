import Database from 'better-sqlite3'
import { ipcMain } from 'electron'
import { IPC_CHANNELS } from '../../shared/constants'
import { DocumentListParams, IncomingDocumentsData } from '../../shared/type'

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

export function IncomingDocumentsRepo(db: Database.Database): void {
  ipcMain.handle(
    IPC_CHANNELS.INCOMING_DOCUMENTS.GET_ALL,
    async (_, params?: DocumentListParams) => {
      try {
        const page = params?.page && params.page > 0 ? params.page : 1
        const limit = params?.limit && params.limit > 0 ? params.limit : 15
        const offset = (page - 1) * limit
        let query = `
          SELECT d.*, p.ten AS partner_name, t.ten_loai AS type_name,
            u.do_khan AS urgency_name, c.do_mat AS confidentiality_name,
            dl.hinh_thuc AS delivery_name, r.ten AS requirement_name,
            dep.ten_don_vi AS department_name, pe.ho_ten AS people_name
          FROM incoming_documents d
          LEFT JOIN partners p ON p.id = d.partner_id
          LEFT JOIN document_types t ON t.id = d.type_id
          LEFT JOIN urgency_levels u ON u.id = d.urgency_id
          LEFT JOIN confidentiality_levels c ON c.id = d.confidentiality_id
          LEFT JOIN delivery_methods dl ON dl.id = d.delivery_id
          LEFT JOIN requirement r ON r.id = d.requirement_id
          LEFT JOIN departments dep ON dep.id = d.department_id
          LEFT JOIN people pe ON pe.id = d.people_id`
        let countQuery = 'SELECT COUNT(*) as total FROM incoming_documents d'
        const queryParams: Array<string | number> = []
        const countParams: string[] = []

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
          const keywordClause = `(${searchColumns.map((column) => `${column} LIKE ?`).join(' OR ')})`
          query += ` WHERE ${keywordClause}`
          countQuery += ` LEFT JOIN partners p ON p.id = d.partner_id
            LEFT JOIN document_types t ON t.id = d.type_id
            LEFT JOIN departments dep ON dep.id = d.department_id
            LEFT JOIN people pe ON pe.id = d.people_id
            WHERE ${keywordClause}`
          const searchValue = `%${keyword}%`
          queryParams.push(...searchColumns.map(() => searchValue))
          countParams.push(...searchColumns.map(() => searchValue))
        }

        for (const filter of params?.filters ?? []) {
          if (searchableFields.includes(filter.field) && filter.value) {
            const conjunction = query.includes(' WHERE ') ? ' AND' : ' WHERE'
            query += `${conjunction} d.${filter.field} LIKE ?`
            countQuery += `${conjunction} d.${filter.field} LIKE ?`
            const searchValue = `%${filter.value}%`
            queryParams.push(searchValue)
            countParams.push(searchValue)
          }
        }

        query += ' ORDER BY d.ngay_den DESC, d.id DESC LIMIT ? OFFSET ?'
        queryParams.push(limit, offset)
        const data = db.prepare(query).all(...queryParams) as IncomingDocumentsData[]
        const total = db.prepare(countQuery).get(...countParams) as { total: number }

        return {
          data,
          pagination: {
            page,
            limit,
            total: total.total,
            totalPages: Math.ceil(total.total / limit)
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
      return db.prepare('SELECT * FROM incoming_documents WHERE id = ?').get(id) as
        IncomingDocumentsData | undefined
    } catch (error) {
      console.error('Lỗi lấy văn bản đến theo ID:', error)
      throw error
    }
  })

  ipcMain.handle(
    IPC_CHANNELS.INCOMING_DOCUMENTS.CREATE,
    async (_, data: Omit<IncomingDocumentsData, 'id' | 'created_at'>) => {
      try {
        const columns: DocumentField[] = [...documentFields]
        const values = columns.map((field) => data[field] ?? null)
        const placeholders = columns.map(() => '?').join(', ')
        const result = db
          .prepare(
            `INSERT INTO incoming_documents (${columns.join(', ')}) VALUES (${placeholders})`
          )
          .run(...values)

        return db
          .prepare('SELECT * FROM incoming_documents WHERE id = ?')
          .get(result.lastInsertRowid) as IncomingDocumentsData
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
        const entries = Object.entries(data).filter(
          ([field, value]) => documentFields.includes(field as DocumentField) && value !== undefined
        )
        if (entries.length === 0) {
          return db.prepare('SELECT * FROM incoming_documents WHERE id = ?').get(id) as
            IncomingDocumentsData | undefined
        }

        const setClause = entries.map(([field]) => `${field} = ?`).join(', ')
        const values = entries.map(([, value]) => value ?? null)
        db.prepare(`UPDATE incoming_documents SET ${setClause} WHERE id = ?`).run(...values, id)
        return db.prepare('SELECT * FROM incoming_documents WHERE id = ?').get(id) as
          IncomingDocumentsData | undefined
      } catch (error) {
        console.error('Lỗi cập nhật văn bản đến:', error)
        throw error
      }
    }
  )

  ipcMain.handle(IPC_CHANNELS.INCOMING_DOCUMENTS.DELETE_ONE, async (_, id: number) => {
    try {
      const result = db.prepare('DELETE FROM incoming_documents WHERE id = ?').run(id)
      return { success: result.changes > 0, id }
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

      const placeholders = ids.map(() => '?').join(', ')
      const result = db
        .prepare(`DELETE FROM incoming_documents WHERE id IN (${placeholders})`)
        .run(...ids)
      return { success: true, count: result.changes }
    } catch (error) {
      console.error('Lỗi xóa nhiều văn bản đến:', error)
      throw error
    }
  })
}
