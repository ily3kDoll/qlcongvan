import { ipcMain } from 'electron'
import { IPC_CHANNELS } from '../../shared/constants'
import { RequirementData } from '../../shared/type'
import { getDb } from './db'

const searchableFields = ['ten']

export function RequirementRepo(): void {
  ipcMain.handle(
    IPC_CHANNELS.REQUIREMENTS.GET_ALL,
    async (
      _,
      params?: { page?: number; limit?: number; filters?: Array<{ field: string; value: string }> }
    ) => {
      try {
        const db = await getDb()
        const page = params?.page && params.page > 0 ? params.page : 1
        const limit = params?.limit && params.limit > 0 ? params.limit : 15
        const offset = (page - 1) * limit

        let whereClause = 'WHERE deleted_at IS NULL'
        const filterParams: string[] = []

        for (const filter of params?.filters ?? []) {
          if (searchableFields.includes(filter.field) && filter.value) {
            filterParams.push(`%${filter.value}%`)
            whereClause += ` AND ${filter.field} ILIKE $${filterParams.length}`
          }
        }

        const countQuery = `SELECT COUNT(*)::int AS total FROM requirement ${whereClause}`
        const countRes = await db.query<{ total: number }>(countQuery, filterParams)
        const total = countRes.rows[0]?.total ?? 0

        const dataParams: Array<string | number> = [...filterParams, limit, offset]
        const dataQuery = `
          SELECT * FROM requirement
          ${whereClause}
          ORDER BY id DESC
          LIMIT $${filterParams.length + 1} OFFSET $${filterParams.length + 2}
        `
        const dataRes = await db.query<RequirementData>(dataQuery, dataParams)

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
        console.error('Lỗi lấy danh sách yêu cầu:', error)
        throw error
      }
    }
  )

  ipcMain.handle(IPC_CHANNELS.REQUIREMENTS.GET_ONE, async (_, id: number) => {
    try {
      const db = await getDb()
      const res = await db.query<RequirementData>(
        'SELECT * FROM requirement WHERE id = $1 AND deleted_at IS NULL',
        [id]
      )
      return res.rows[0]
    } catch (error) {
      console.error('Lỗi lấy yêu cầu theo ID:', error)
      throw error
    }
  })

  ipcMain.handle(
    IPC_CHANNELS.REQUIREMENTS.CREATE,
    async (_, data: Omit<RequirementData, 'id' | 'created_at' | 'deleted_at'>) => {
      try {
        const db = await getDb()
        const res = await db.query<RequirementData>(
          `INSERT INTO requirement (ten, created_at)
           VALUES ($1, $2)
           RETURNING *`,
          [data.ten, new Date().toISOString()]
        )
        return res.rows[0]
      } catch (error) {
        console.error('Lỗi tạo yêu cầu:', error)
        throw error
      }
    }
  )

  ipcMain.handle(
    IPC_CHANNELS.REQUIREMENTS.UPDATE,
    async (
      _,
      {
        id,
        data
      }: {
        id: number
        data: Partial<Omit<RequirementData, 'id' | 'created_at' | 'deleted_at'>>
      }
    ) => {
      try {
        const db = await getDb()
        if (data.ten === undefined) {
          const res = await db.query<RequirementData>('SELECT * FROM requirement WHERE id = $1', [
            id
          ])
          return res.rows[0]
        }

        const res = await db.query<RequirementData>(
          `UPDATE requirement
           SET ten = $1
           WHERE id = $2
           RETURNING *`,
          [data.ten, id]
        )
        return res.rows[0]
      } catch (error) {
        console.error('Lỗi cập nhật yêu cầu:', error)
        throw error
      }
    }
  )

  ipcMain.handle(IPC_CHANNELS.REQUIREMENTS.DELETE_ONE, async (_, id: number) => {
    try {
      const db = await getDb()
      const res = await db.query('UPDATE requirement SET deleted_at = $1 WHERE id = $2', [
        new Date().toISOString(),
        id
      ])
      return { success: (res.affectedRows ?? 0) > 0, id }
    } catch (error) {
      console.error('Lỗi xóa yêu cầu:', error)
      throw error
    }
  })

  ipcMain.handle(IPC_CHANNELS.REQUIREMENTS.DELETE_MANY, async (_, ids: number[]) => {
    try {
      if (!ids.length) return { success: false, count: 0 }
      const db = await getDb()
      const res = await db.query(
        'UPDATE requirement SET deleted_at = $1 WHERE id = ANY($2::int[])',
        [new Date().toISOString(), ids]
      )
      return { success: true, count: res.affectedRows ?? 0 }
    } catch (error) {
      console.error('Lỗi xóa nhiều yêu cầu:', error)
      throw error
    }
  })
}
