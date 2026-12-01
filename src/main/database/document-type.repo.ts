import { ipcMain } from 'electron'
import { IPC_CHANNELS } from '../../shared/constants'
import { DocumentTypeData } from '../../shared/type'
import { getDb } from './db'

const SEARCHABLE_FIELDS = ['ten_loai', 'viet_tat', 'mau_van_ban_url'] as const
const MUTABLE_FIELDS = [
  'ten_loai',
  'viet_tat',
  'so_di_cuoi_truoc',
  'mau_van_ban_url',
  'is_active'
] as const

export function DocumentTypeRepository(): void {
  // 1. LẤY TẤT CẢ (Phân trang + Tìm kiếm nhiều field)
  ipcMain.handle(
    IPC_CHANNELS.DOCUMENT_TYPES.GET_ALL,
    async (
      _,
      params?: { page?: number; limit?: number; filters?: Array<{ field: string; value: string }> }
    ) => {
      try {
        const db = await getDb()
        const page = params?.page && params.page > 0 ? params.page : 1
        const limit = params?.limit && params.limit > 0 ? params.limit : 15
        const offset = (page - 1) * limit
        const filters = params?.filters || []

        let whereClause = 'WHERE deleted_at IS NULL'
        const filterParams: string[] = []

        for (const filter of filters) {
          if (
            filter.field &&
            (SEARCHABLE_FIELDS as readonly string[]).includes(filter.field) &&
            filter.value
          ) {
            filterParams.push(`%${filter.value}%`)
            whereClause += ` AND ${filter.field} ILIKE $${filterParams.length}`
          }
        }

        const countQuery = `SELECT COUNT(*)::int AS total FROM document_types ${whereClause}`
        const countRes = await db.query<{ total: number }>(countQuery, filterParams)
        const total = countRes.rows[0]?.total ?? 0

        const dataParams: Array<string | number> = [...filterParams, limit, offset]
        const dataQuery = `
          SELECT * FROM document_types
          ${whereClause}
          ORDER BY id DESC
          LIMIT $${filterParams.length + 1} OFFSET $${filterParams.length + 2}
        `
        const dataRes = await db.query<DocumentTypeData>(dataQuery, dataParams)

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
        console.error('Lỗi lấy dữ liệu loại văn bản phân trang:', error)
        throw error
      }
    }
  )

  // 2. LẤY MỘT (Tìm kiếm theo ID)
  ipcMain.handle(IPC_CHANNELS.DOCUMENT_TYPES.GET_ONE, async (_, id: number) => {
    try {
      const db = await getDb()
      const res = await db.query<DocumentTypeData>(
        'SELECT * FROM document_types WHERE id = $1 AND deleted_at IS NULL',
        [id]
      )
      return res.rows[0]
    } catch (error) {
      console.error('Lỗi lấy loại văn bản theo ID:', error)
      throw error
    }
  })

  // 3. TẠO (Tự động thêm ngày tạo, bỏ qua ID tự sinh)
  ipcMain.handle(
    IPC_CHANNELS.DOCUMENT_TYPES.CREATE,
    async (_, data: Omit<DocumentTypeData, 'id' | 'created_at' | 'deleted_at'>) => {
      try {
        const db = await getDb()
        const entries = Object.entries(data)
          .filter(
            ([key, value]) =>
              (MUTABLE_FIELDS as readonly string[]).includes(key) && value !== undefined
          )
          .map(([key, value]) => [key, key === 'is_active' ? Boolean(value) : value] as const)

        const keys = entries.map(([key]) => key)
        const values: unknown[] = entries.map(([, value]) => value)

        keys.push('created_at')
        values.push(new Date().toISOString())

        const placeholders = keys.map((_, idx) => `$${idx + 1}`).join(', ')
        const query = `
          INSERT INTO document_types (${keys.join(', ')})
          VALUES (${placeholders})
          RETURNING *
        `

        const res = await db.query<DocumentTypeData>(query, values)
        return res.rows[0]
      } catch (error) {
        console.error('Lỗi tạo loại văn bản:', error)
        throw error
      }
    }
  )

  // 4. CẬP NHẬT (Tìm theo ID, bỏ qua các trường undefined)
  ipcMain.handle(
    IPC_CHANNELS.DOCUMENT_TYPES.UPDATE,
    async (
      _,
      {
        id,
        data
      }: { id: number; data: Partial<Omit<DocumentTypeData, 'id' | 'created_at' | 'deleted_at'>> }
    ) => {
      try {
        const db = await getDb()
        const entries = Object.entries(data)
          .filter(
            ([key, value]) =>
              (MUTABLE_FIELDS as readonly string[]).includes(key) && value !== undefined
          )
          .map(([key, value]) => [key, key === 'is_active' ? Boolean(value) : value] as const)

        if (entries.length === 0) {
          const res = await db.query<DocumentTypeData>(
            'SELECT * FROM document_types WHERE id = $1',
            [id]
          )
          return res.rows[0]
        }

        const setClause = entries.map(([key], idx) => `${key} = $${idx + 1}`).join(', ')
        const values: unknown[] = entries.map(([, value]) => value)
        values.push(id)

        const query = `
          UPDATE document_types
          SET ${setClause}
          WHERE id = $${values.length}
          RETURNING *
        `
        const res = await db.query<DocumentTypeData>(query, values)
        return res.rows[0]
      } catch (error) {
        console.error('Lỗi cập nhật loại văn bản:', error)
        throw error
      }
    }
  )

  // 5. XÓA MỘT (Xóa mềm - Cập nhật deleted_at thành thời gian hiện tại)
  ipcMain.handle(IPC_CHANNELS.DOCUMENT_TYPES.DELETE_ONE, async (_, id: number) => {
    try {
      const db = await getDb()
      const deletedAt = new Date().toISOString()
      const res = await db.query('UPDATE document_types SET deleted_at = $1 WHERE id = $2', [
        deletedAt,
        id
      ])

      return { success: (res.affectedRows ?? 0) > 0, id }
    } catch (error) {
      console.error('Lỗi xóa mềm loại văn bản:', error)
      throw error
    }
  })

  // 6. XÓA NHIỀU (Xóa mềm theo danh sách ID - Cập nhật deleted_at)
  ipcMain.handle(IPC_CHANNELS.DOCUMENT_TYPES.DELETE_MANY, async (_, ids: number[]) => {
    try {
      if (!ids || ids.length === 0) {
        return { success: false, count: 0 }
      }

      const db = await getDb()
      const deletedAt = new Date().toISOString()
      const res = await db.query(
        'UPDATE document_types SET deleted_at = $1 WHERE id = ANY($2::int[])',
        [deletedAt, ids]
      )

      return { success: true, count: res.affectedRows ?? 0 }
    } catch (error) {
      console.error('Lỗi xóa mềm nhiều loại văn bản:', error)
      throw error
    }
  })
}
