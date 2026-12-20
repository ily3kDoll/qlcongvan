import { ipcMain } from 'electron'
import { IPC_CHANNELS } from '../../shared/constants'
import { UrgencyLevelsData } from '../../shared/type'
import { getUrgencyColorByDays, isValidHexColor } from '../../shared/urgency-color'
import { getDb } from './db'

export function UrgencyLevelsRepository(): void {
  ipcMain.handle(
    IPC_CHANNELS.URGENCY_LEVELS.GET_ALL,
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
          if (filter.field === 'do_khan' && filter.value) {
            filterParams.push(`%${filter.value}%`)
            whereClause += ` AND do_khan ILIKE $${filterParams.length}`
          }
        }

        const countQuery = `SELECT COUNT(*)::int AS total FROM urgency_levels ${whereClause}`
        const countRes = await db.query<{ total: number }>(countQuery, filterParams)
        const total = countRes.rows[0]?.total ?? 0

        const dataParams: Array<string | number> = [...filterParams, limit, offset]
        const dataQuery = `
          SELECT * FROM urgency_levels
          ${whereClause}
          ORDER BY id DESC
          LIMIT $${filterParams.length + 1} OFFSET $${filterParams.length + 2}
        `
        const dataRes = await db.query<UrgencyLevelsData>(dataQuery, dataParams)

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
        console.error('Lỗi lấy dữ liệu mức độ khẩn:', error)
        throw error
      }
    }
  )

  ipcMain.handle(IPC_CHANNELS.URGENCY_LEVELS.GET_ONE, async (_, id: number) => {
    try {
      const db = await getDb()
      const res = await db.query<UrgencyLevelsData>(
        'SELECT * FROM urgency_levels WHERE id = $1 AND deleted_at IS NULL',
        [id]
      )
      return res.rows[0]
    } catch (error) {
      console.error('Lỗi lấy mức độ khẩn theo ID:', error)
      throw error
    }
  })

  ipcMain.handle(
    IPC_CHANNELS.URGENCY_LEVELS.CREATE,
    async (_, data: Omit<UrgencyLevelsData, 'id' | 'created_at' | 'deleted_at'>) => {
      try {
        const db = await getDb()
        const resolvedColor = isValidHexColor(data.mau_sac)
          ? data.mau_sac.trim().toLowerCase()
          : getUrgencyColorByDays(data.so_ngay_xu_ly)
        const res = await db.query<UrgencyLevelsData>(
          `INSERT INTO urgency_levels (do_khan, so_ngay_xu_ly, mau_sac, created_at)
           VALUES ($1, $2, $3, $4)
           RETURNING *`,
          [data.do_khan, data.so_ngay_xu_ly, resolvedColor, new Date().toISOString()]
        )
        return res.rows[0]
      } catch (error) {
        console.error('Lỗi tạo mức độ khẩn:', error)
        throw error
      }
    }
  )

  ipcMain.handle(
    IPC_CHANNELS.URGENCY_LEVELS.UPDATE,
    async (
      _,
      {
        id,
        data
      }: {
        id: number
        data: Partial<Omit<UrgencyLevelsData, 'id' | 'created_at' | 'deleted_at'>>
      }
    ) => {
      try {
        const db = await getDb()
        const updates: string[] = []
        const values: Array<string | number> = []

        if (data.do_khan !== undefined) {
          values.push(data.do_khan)
          updates.push(`do_khan = $${values.length}`)
        }
        if (data.so_ngay_xu_ly !== undefined) {
          values.push(data.so_ngay_xu_ly)
          updates.push(`so_ngay_xu_ly = $${values.length}`)
        }
        if (data.mau_sac !== undefined) {
          const normalizedColor = isValidHexColor(data.mau_sac)
            ? data.mau_sac.trim().toLowerCase()
            : data.so_ngay_xu_ly !== undefined
              ? getUrgencyColorByDays(data.so_ngay_xu_ly)
              : null
          if (normalizedColor !== null) {
            values.push(normalizedColor)
            updates.push(`mau_sac = $${values.length}`)
          }
        }

        if (updates.length === 0) {
          const res = await db.query<UrgencyLevelsData>(
            'SELECT * FROM urgency_levels WHERE id = $1',
            [id]
          )
          return res.rows[0]
        }

        values.push(id)
        const res = await db.query<UrgencyLevelsData>(
          `UPDATE urgency_levels
           SET ${updates.join(', ')}
           WHERE id = $${values.length}
           RETURNING *`,
          values
        )
        return res.rows[0]
      } catch (error) {
        console.error('Lỗi cập nhật mức độ khẩn:', error)
        throw error
      }
    }
  )

  ipcMain.handle(IPC_CHANNELS.URGENCY_LEVELS.DELETE_ONE, async (_, id: number) => {
    try {
      const db = await getDb()
      const res = await db.query('UPDATE urgency_levels SET deleted_at = $1 WHERE id = $2', [
        new Date().toISOString(),
        id
      ])
      return { success: (res.affectedRows ?? 0) > 0, id }
    } catch (error) {
      console.error('Lỗi xóa mức độ khẩn:', error)
      throw error
    }
  })

  ipcMain.handle(IPC_CHANNELS.URGENCY_LEVELS.DELETE_MANY, async (_, ids: number[]) => {
    try {
      if (!ids.length) {
        return { success: false, count: 0 }
      }

      const db = await getDb()
      const res = await db.query(
        'UPDATE urgency_levels SET deleted_at = $1 WHERE id = ANY($2::int[])',
        [new Date().toISOString(), ids]
      )
      return { success: true, count: res.affectedRows ?? 0 }
    } catch (error) {
      console.error('Lỗi xóa nhiều mức độ khẩn:', error)
      throw error
    }
  })
}
