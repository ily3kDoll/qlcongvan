import { ipcMain } from 'electron'
import { IPC_CHANNELS } from '../../shared/constants'
import { DepartmentData } from '../../shared/type'
import { getDb } from './db'

const ALLOWED_FIELDS = ['ten_don_vi', 'viet_tat', 'email'] as const

export function DepartmentRepository(): void {
  // 1. LẤY TẤT CẢ (Phân trang + Tìm kiếm nhiều field)
  ipcMain.handle(
    IPC_CHANNELS.DEPARTMENTS.GET_ALL,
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
            (ALLOWED_FIELDS as readonly string[]).includes(filter.field) &&
            filter.value
          ) {
            filterParams.push(`%${filter.value}%`)
            whereClause += ` AND ${filter.field} ILIKE $${filterParams.length}`
          }
        }

        const countQuery = `SELECT COUNT(*)::int AS total FROM departments ${whereClause}`
        const countRes = await db.query<{ total: number }>(countQuery, filterParams)
        const total = countRes.rows[0]?.total ?? 0

        const dataParams: Array<string | number> = [...filterParams, limit, offset]
        const dataQuery = `
          SELECT * FROM departments
          ${whereClause}
          ORDER BY id DESC
          LIMIT $${filterParams.length + 1} OFFSET $${filterParams.length + 2}
        `
        const dataRes = await db.query<DepartmentData>(dataQuery, dataParams)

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
        console.error('Lỗi lấy dữ liệu phân trang:', error)
        throw error
      }
    }
  )

  // 2. LẤY MỘT (Tìm kiếm theo ID)
  ipcMain.handle(IPC_CHANNELS.DEPARTMENTS.GET_ONE, async (_, id: number) => {
    try {
      const db = await getDb()
      const res = await db.query<DepartmentData>(
        'SELECT * FROM departments WHERE id = $1 AND deleted_at IS NULL',
        [id]
      )
      return res.rows[0]
    } catch (error) {
      console.error('Lỗi lấy dữ liệu theo ID:', error)
      throw error
    }
  })

  // 3. TẠO (Tự động thêm ngày tạo, bỏ qua ID tự sinh)
  ipcMain.handle(
    IPC_CHANNELS.DEPARTMENTS.CREATE,
    async (_, data: Omit<DepartmentData, 'id' | 'created_at' | 'deleted_at'>) => {
      try {
        const db = await getDb()
        const entries = Object.entries(data).filter(
          ([key, value]) =>
            (ALLOWED_FIELDS as readonly string[]).includes(key) && value !== undefined
        )

        const keys = entries.map(([key]) => key)
        const values: unknown[] = entries.map(([, value]) => value)

        keys.push('created_at')
        values.push(new Date().toISOString())

        const placeholders = keys.map((_, idx) => `$${idx + 1}`).join(', ')
        const query = `
          INSERT INTO departments (${keys.join(', ')})
          VALUES (${placeholders})
          RETURNING *
        `

        const res = await db.query<DepartmentData>(query, values)
        return res.rows[0]
      } catch (error) {
        console.error('Lỗi tạo dữ liệu:', error)
        throw error
      }
    }
  )

  // 4. CẬP NHẬT (Tìm theo ID, bỏ qua các trường undefined)
  ipcMain.handle(
    IPC_CHANNELS.DEPARTMENTS.UPDATE,
    async (
      _,
      {
        id,
        data
      }: { id: number; data: Partial<Omit<DepartmentData, 'id' | 'created_at' | 'deleted_at'>> }
    ) => {
      try {
        const db = await getDb()
        const entries = Object.entries(data).filter(
          ([key, value]) =>
            (ALLOWED_FIELDS as readonly string[]).includes(key) && value !== undefined
        )

        if (entries.length === 0) {
          const res = await db.query<DepartmentData>('SELECT * FROM departments WHERE id = $1', [
            id
          ])
          return res.rows[0]
        }

        const setClause = entries.map(([key], idx) => `${key} = $${idx + 1}`).join(', ')
        const values: unknown[] = entries.map(([, value]) => value)
        values.push(id)

        const query = `
          UPDATE departments
          SET ${setClause}
          WHERE id = $${values.length}
          RETURNING *
        `
        const res = await db.query<DepartmentData>(query, values)
        return res.rows[0]
      } catch (error) {
        console.error('Lỗi cập nhật dữ liệu:', error)
        throw error
      }
    }
  )

  // 5. XÓA MỘT (Xóa mềm - Cập nhật deleted_at thành thời gian hiện tại)
  ipcMain.handle(IPC_CHANNELS.DEPARTMENTS.DELETE_ONE, async (_, id: number) => {
    try {
      const db = await getDb()
      const deletedAt = new Date().toISOString()
      const res = await db.query('UPDATE departments SET deleted_at = $1 WHERE id = $2', [
        deletedAt,
        id
      ])

      return { success: (res.affectedRows ?? 0) > 0, id }
    } catch (error) {
      console.error('Lỗi xóa dữ liệu:', error)
      throw error
    }
  })

  // 6. XÓA NHIỀU (Xóa mềm theo danh sách ID - Cập nhật deleted_at)
  ipcMain.handle(IPC_CHANNELS.DEPARTMENTS.DELETE_MANY, async (_, ids: number[]) => {
    try {
      if (!ids || ids.length === 0) {
        return { success: false, count: 0 }
      }

      const db = await getDb()
      const deletedAt = new Date().toISOString()
      const res = await db.query(
        'UPDATE departments SET deleted_at = $1 WHERE id = ANY($2::int[])',
        [deletedAt, ids]
      )

      return { success: true, count: res.affectedRows ?? 0 }
    } catch (error) {
      console.error('Lỗi xóa nhiều dữ liệu:', error)
      throw error
    }
  })
}
