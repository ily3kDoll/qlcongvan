import { getDb } from './db'
import { ipcMain } from 'electron'
import { IPC_CHANNELS } from '../../shared/constants'
import { ConfidentialityLevelsData } from '../../shared/type'

export function ConfidentialityLevelsRepo(): void {
  ipcMain.handle(
    IPC_CHANNELS.CONFIDENTIALITY_LEVELS.GET_ALL,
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
          if (filter.field === 'do_mat' && filter.value) {
            filterParams.push(`%${filter.value}%`)
            whereClause += ` AND do_mat ILIKE $${filterParams.length}`
          }
        }

        const countQuery = `SELECT COUNT(*)::int AS total FROM confidentiality_levels ${whereClause}`
        const countRes = await db.query<{ total: number }>(countQuery, filterParams)
        const total = countRes.rows[0]?.total ?? 0

        const dataParams: Array<string | number> = [...filterParams, limit, offset]
        const dataQuery = `
          SELECT * FROM confidentiality_levels
          ${whereClause}
          ORDER BY id DESC
          LIMIT $${filterParams.length + 1} OFFSET $${filterParams.length + 2}
        `
        const dataRes = await db.query<ConfidentialityLevelsData>(dataQuery, dataParams)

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
        console.error('Lỗi lấy danh sách độ mật:', error)
        throw error
      }
    }
  )

  ipcMain.handle(IPC_CHANNELS.CONFIDENTIALITY_LEVELS.GET_ONE, async (_, id: number) => {
    try {
      const db = await getDb()
      const res = await db.query<ConfidentialityLevelsData>(
        'SELECT * FROM confidentiality_levels WHERE id = $1 AND deleted_at IS NULL',
        [id]
      )
      return res.rows[0]
    } catch (error) {
      console.error('Lỗi lấy độ mật theo ID:', error)
      throw error
    }
  })

  ipcMain.handle(
    IPC_CHANNELS.CONFIDENTIALITY_LEVELS.CREATE,
    async (_, data: Omit<ConfidentialityLevelsData, 'id' | 'created_at' | 'deleted_at'>) => {
      try {
        const db = await getDb()
        const res = await db.query<ConfidentialityLevelsData>(
          `INSERT INTO confidentiality_levels (do_mat, created_at)
           VALUES ($1, $2)
           RETURNING *`,
          [data.do_mat, new Date().toISOString()]
        )
        return res.rows[0]
      } catch (error) {
        console.error('Lỗi tạo độ mật:', error)
        throw error
      }
    }
  )

  ipcMain.handle(
    IPC_CHANNELS.CONFIDENTIALITY_LEVELS.UPDATE,
    async (
      _,
      {
        id,
        data
      }: {
        id: number
        data: Partial<Omit<ConfidentialityLevelsData, 'id' | 'created_at' | 'deleted_at'>>
      }
    ) => {
      try {
        const db = await getDb()
        if (data.do_mat === undefined) {
          const res = await db.query<ConfidentialityLevelsData>(
            'SELECT * FROM confidentiality_levels WHERE id = $1',
            [id]
          )
          return res.rows[0]
        }

        const res = await db.query<ConfidentialityLevelsData>(
          `UPDATE confidentiality_levels
           SET do_mat = $1
           WHERE id = $2
           RETURNING *`,
          [data.do_mat, id]
        )
        return res.rows[0]
      } catch (error) {
        console.error('Lỗi cập nhật độ mật:', error)
        throw error
      }
    }
  )

  ipcMain.handle(IPC_CHANNELS.CONFIDENTIALITY_LEVELS.DELETE_ONE, async (_, id: number) => {
    try {
      const db = await getDb()
      const res = await db.query(
        'UPDATE confidentiality_levels SET deleted_at = $1 WHERE id = $2',
        [new Date().toISOString(), id]
      )
      return { success: (res.affectedRows ?? 0) > 0, id }
    } catch (error) {
      console.error('Lỗi xóa độ mật:', error)
      throw error
    }
  })

  ipcMain.handle(IPC_CHANNELS.CONFIDENTIALITY_LEVELS.DELETE_MANY, async (_, ids: number[]) => {
    try {
      if (!ids.length) {
        return { success: false, count: 0 }
      }

      const db = await getDb()
      const res = await db.query(
        'UPDATE confidentiality_levels SET deleted_at = $1 WHERE id = ANY($2::int[])',
        [new Date().toISOString(), ids]
      )
      return { success: true, count: res.affectedRows ?? 0 }
    } catch (error) {
      console.error('Lỗi xóa nhiều độ mật:', error)
      throw error
    }
  })
}
