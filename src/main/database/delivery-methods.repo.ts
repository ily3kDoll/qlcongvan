import { ipcMain } from 'electron'
import { IPC_CHANNELS } from '../../shared/constants'
import { DeliveryMethodsData } from '../../shared/type'
import { getDb } from './db'

export function DeliveryMethodsRepo(): void {
  ipcMain.handle(
    IPC_CHANNELS.DELIVERY_METHODS.GET_ALL,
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
          if (filter.field === 'hinh_thuc' && filter.value) {
            filterParams.push(`%${filter.value}%`)
            whereClause += ` AND hinh_thuc ILIKE $${filterParams.length}`
          }
        }

        const countQuery = `SELECT COUNT(*)::int AS total FROM delivery_methods ${whereClause}`
        const countRes = await db.query<{ total: number }>(countQuery, filterParams)
        const total = countRes.rows[0]?.total ?? 0

        const dataParams: Array<string | number> = [...filterParams, limit, offset]
        const dataQuery = `
          SELECT * FROM delivery_methods
          ${whereClause}
          ORDER BY id DESC
          LIMIT $${filterParams.length + 1} OFFSET $${filterParams.length + 2}
        `
        const dataRes = await db.query<DeliveryMethodsData>(dataQuery, dataParams)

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
        console.error('Lỗi lấy danh sách hình thức gửi:', error)
        throw error
      }
    }
  )

  ipcMain.handle(IPC_CHANNELS.DELIVERY_METHODS.GET_ONE, async (_, id: number) => {
    try {
      const db = await getDb()
      const res = await db.query<DeliveryMethodsData>(
        'SELECT * FROM delivery_methods WHERE id = $1 AND deleted_at IS NULL',
        [id]
      )
      return res.rows[0]
    } catch (error) {
      console.error('Lỗi lấy hình thức gửi theo ID:', error)
      throw error
    }
  })

  ipcMain.handle(
    IPC_CHANNELS.DELIVERY_METHODS.CREATE,
    async (_, data: Omit<DeliveryMethodsData, 'id' | 'created_at' | 'deleted_at'>) => {
      try {
        const db = await getDb()
        const res = await db.query<DeliveryMethodsData>(
          `INSERT INTO delivery_methods (hinh_thuc, created_at)
           VALUES ($1, $2)
           RETURNING *`,
          [data.hinh_thuc, new Date().toISOString()]
        )
        return res.rows[0]
      } catch (error) {
        console.error('Lỗi tạo hình thức gửi:', error)
        throw error
      }
    }
  )

  ipcMain.handle(
    IPC_CHANNELS.DELIVERY_METHODS.UPDATE,
    async (
      _,
      {
        id,
        data
      }: {
        id: number
        data: Partial<Omit<DeliveryMethodsData, 'id' | 'created_at' | 'deleted_at'>>
      }
    ) => {
      try {
        const db = await getDb()
        if (data.hinh_thuc === undefined) {
          const res = await db.query<DeliveryMethodsData>(
            'SELECT * FROM delivery_methods WHERE id = $1',
            [id]
          )
          return res.rows[0]
        }

        const res = await db.query<DeliveryMethodsData>(
          `UPDATE delivery_methods
           SET hinh_thuc = $1
           WHERE id = $2
           RETURNING *`,
          [data.hinh_thuc, id]
        )
        return res.rows[0]
      } catch (error) {
        console.error('Lỗi cập nhật hình thức gửi:', error)
        throw error
      }
    }
  )

  ipcMain.handle(IPC_CHANNELS.DELIVERY_METHODS.DELETE_ONE, async (_, id: number) => {
    try {
      const db = await getDb()
      const res = await db.query('UPDATE delivery_methods SET deleted_at = $1 WHERE id = $2', [
        new Date().toISOString(),
        id
      ])
      return { success: (res.affectedRows ?? 0) > 0, id }
    } catch (error) {
      console.error('Lỗi xóa hình thức gửi:', error)
      throw error
    }
  })

  ipcMain.handle(IPC_CHANNELS.DELIVERY_METHODS.DELETE_MANY, async (_, ids: number[]) => {
    try {
      if (!ids.length) {
        return { success: false, count: 0 }
      }

      const db = await getDb()
      const res = await db.query(
        'UPDATE delivery_methods SET deleted_at = $1 WHERE id = ANY($2::int[])',
        [new Date().toISOString(), ids]
      )
      return { success: true, count: res.affectedRows ?? 0 }
    } catch (error) {
      console.error('Lỗi xóa nhiều hình thức gửi:', error)
      throw error
    }
  })
}
