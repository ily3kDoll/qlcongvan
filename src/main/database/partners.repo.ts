import { ipcMain } from 'electron'
import { IPC_CHANNELS } from '../../shared/constants'
import { PartnersData } from '../../shared/type'
import { getDb } from './db'

const searchableFields = ['ten']

export function PartnersRepo(): void {
  ipcMain.handle(
    IPC_CHANNELS.PARTNERS.GET_ALL,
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

        const countQuery = `SELECT COUNT(*)::int AS total FROM partners ${whereClause}`
        const countRes = await db.query<{ total: number }>(countQuery, filterParams)
        const total = countRes.rows[0]?.total ?? 0

        const dataParams: Array<string | number> = [...filterParams, limit, offset]
        const dataQuery = `
          SELECT * FROM partners
          ${whereClause}
          ORDER BY id DESC
          LIMIT $${filterParams.length + 1} OFFSET $${filterParams.length + 2}
        `
        const dataRes = await db.query<PartnersData>(dataQuery, dataParams)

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
        console.error('Lỗi lấy danh sách cơ quan gửi / nhận:', error)
        throw error
      }
    }
  )

  ipcMain.handle(IPC_CHANNELS.PARTNERS.GET_ONE, async (_, id: number) => {
    try {
      const db = await getDb()
      const res = await db.query<PartnersData>(
        'SELECT * FROM partners WHERE id = $1 AND deleted_at IS NULL',
        [id]
      )
      return res.rows[0]
    } catch (error) {
      console.error('Lỗi lấy cơ quan gửi / nhận theo ID:', error)
      throw error
    }
  })

  ipcMain.handle(
    IPC_CHANNELS.PARTNERS.CREATE,
    async (_, data: Omit<PartnersData, 'id' | 'created_at' | 'deleted_at'>) => {
      try {
        const db = await getDb()
        const res = await db.query<PartnersData>(
          `INSERT INTO partners (ten, created_at)
           VALUES ($1, $2)
           RETURNING *`,
          [data.ten, new Date().toISOString()]
        )
        return res.rows[0]
      } catch (error) {
        console.error('Lỗi tạo cơ quan gửi / nhận:', error)
        throw error
      }
    }
  )

  ipcMain.handle(
    IPC_CHANNELS.PARTNERS.UPDATE,
    async (
      _,
      {
        id,
        data
      }: {
        id: number
        data: Partial<Omit<PartnersData, 'id' | 'created_at' | 'deleted_at'>>
      }
    ) => {
      try {
        const db = await getDb()
        if (data.ten === undefined) {
          const res = await db.query<PartnersData>('SELECT * FROM partners WHERE id = $1', [id])
          return res.rows[0]
        }

        const res = await db.query<PartnersData>(
          `UPDATE partners
           SET ten = $1
           WHERE id = $2
           RETURNING *`,
          [data.ten, id]
        )
        return res.rows[0]
      } catch (error) {
        console.error('Lỗi cập nhật cơ quan gửi / nhận:', error)
        throw error
      }
    }
  )

  ipcMain.handle(IPC_CHANNELS.PARTNERS.DELETE_ONE, async (_, id: number) => {
    try {
      const db = await getDb()
      const res = await db.query('UPDATE partners SET deleted_at = $1 WHERE id = $2', [
        new Date().toISOString(),
        id
      ])
      return { success: (res.affectedRows ?? 0) > 0, id }
    } catch (error) {
      console.error('Lỗi xóa cơ quan gửi / nhận:', error)
      throw error
    }
  })

  ipcMain.handle(IPC_CHANNELS.PARTNERS.DELETE_MANY, async (_, ids: number[]) => {
    try {
      if (!ids.length) {
        return { success: false, count: 0 }
      }

      const db = await getDb()
      const res = await db.query('UPDATE partners SET deleted_at = $1 WHERE id = ANY($2::int[])', [
        new Date().toISOString(),
        ids
      ])
      return { success: true, count: res.affectedRows ?? 0 }
    } catch (error) {
      console.error('Lỗi xóa nhiều cơ quan gửi / nhận:', error)
      throw error
    }
  })
}
