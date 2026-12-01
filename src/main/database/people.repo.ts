import { ipcMain } from 'electron'
import { IPC_CHANNELS } from '../../shared/constants'
import { PeopleData } from '../../shared/type'
import { getDb } from './db'

const searchableFields = ['ho_ten', 'chuc_vu', 'email']

export function PeopleRepo(): void {
  ipcMain.handle(
    IPC_CHANNELS.PEOPLE.GET_ALL,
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

        const countQuery = `SELECT COUNT(*)::int AS total FROM people ${whereClause}`
        const countRes = await db.query<{ total: number }>(countQuery, filterParams)
        const total = countRes.rows[0]?.total ?? 0

        const dataParams: Array<string | number> = [...filterParams, limit, offset]
        const dataQuery = `
          SELECT * FROM people
          ${whereClause}
          ORDER BY id DESC
          LIMIT $${filterParams.length + 1} OFFSET $${filterParams.length + 2}
        `
        const dataRes = await db.query<PeopleData>(dataQuery, dataParams)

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
        console.error('Lỗi lấy danh sách người xử lý:', error)
        throw error
      }
    }
  )

  ipcMain.handle(IPC_CHANNELS.PEOPLE.GET_ONE, async (_, id: number) => {
    try {
      const db = await getDb()
      const res = await db.query<PeopleData>(
        'SELECT * FROM people WHERE id = $1 AND deleted_at IS NULL',
        [id]
      )
      return res.rows[0]
    } catch (error) {
      console.error('Lỗi lấy người xử lý theo ID:', error)
      throw error
    }
  })

  ipcMain.handle(
    IPC_CHANNELS.PEOPLE.CREATE,
    async (_, data: Omit<PeopleData, 'id' | 'created_at' | 'deleted_at'>) => {
      try {
        const db = await getDb()
        const res = await db.query<PeopleData>(
          `INSERT INTO people (
            ho_ten, chuc_vu, email, department_id, is_signer, is_active, created_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7)
          RETURNING *`,
          [
            data.ho_ten,
            data.chuc_vu ?? null,
            data.email ?? null,
            data.department_id ?? null,
            Boolean(data.is_signer),
            data.is_active !== undefined ? Boolean(data.is_active) : true,
            new Date().toISOString()
          ]
        )
        return res.rows[0]
      } catch (error) {
        console.error('Lỗi tạo người xử lý:', error)
        throw error
      }
    }
  )

  ipcMain.handle(
    IPC_CHANNELS.PEOPLE.UPDATE,
    async (
      _,
      {
        id,
        data
      }: {
        id: number
        data: Partial<Omit<PeopleData, 'id' | 'created_at' | 'deleted_at'>>
      }
    ) => {
      try {
        const db = await getDb()
        const allowedFields = [
          'ho_ten',
          'chuc_vu',
          'email',
          'department_id',
          'is_signer',
          'is_active'
        ] as const

        const entries = allowedFields
          .filter((field) => data[field] !== undefined)
          .map(
            (field) =>
              [
                field,
                field === 'is_signer' || field === 'is_active' ? Boolean(data[field]) : data[field]
              ] as const
          )

        if (entries.length === 0) {
          const res = await db.query<PeopleData>('SELECT * FROM people WHERE id = $1', [id])
          return res.rows[0]
        }

        const setClause = entries.map(([field], idx) => `${field} = $${idx + 1}`).join(', ')
        const values: unknown[] = entries.map(([, value]) => value)
        values.push(id)

        const res = await db.query<PeopleData>(
          `UPDATE people
           SET ${setClause}
           WHERE id = $${values.length}
           RETURNING *`,
          values
        )
        return res.rows[0]
      } catch (error) {
        console.error('Lỗi cập nhật người xử lý:', error)
        throw error
      }
    }
  )

  ipcMain.handle(IPC_CHANNELS.PEOPLE.DELETE_ONE, async (_, id: number) => {
    try {
      const db = await getDb()
      const res = await db.query('UPDATE people SET deleted_at = $1 WHERE id = $2', [
        new Date().toISOString(),
        id
      ])
      return { success: (res.affectedRows ?? 0) > 0, id }
    } catch (error) {
      console.error('Lỗi xóa người xử lý:', error)
      throw error
    }
  })

  ipcMain.handle(IPC_CHANNELS.PEOPLE.DELETE_MANY, async (_, ids: number[]) => {
    try {
      if (!ids.length) {
        return { success: false, count: 0 }
      }

      const db = await getDb()
      const res = await db.query('UPDATE people SET deleted_at = $1 WHERE id = ANY($2::int[])', [
        new Date().toISOString(),
        ids
      ])
      return { success: true, count: res.affectedRows ?? 0 }
    } catch (error) {
      console.error('Lỗi xóa nhiều người xử lý:', error)
      throw error
    }
  })
}
