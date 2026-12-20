import { type Transaction } from '@electric-sql/pglite'
import { ipcMain } from 'electron'
import { IPC_CHANNELS } from '../../shared/constants'
import { DocumentListParams, IncomingDocumentsData } from '../../shared/type'
import {
  parsePositiveId,
  resolveOrCreatePerson,
  resolveOrCreateSimpleCategory,
  type SimpleCategoryTableConfig
} from './category-resolver'
import { getDb } from './db'

const documentColumns = [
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

type DocumentColumn = (typeof documentColumns)[number]

const scalarFields = [
  'so_den',
  'ngay_den',
  'so_ky_hieu_goc',
  'ngay_van_ban',
  'trich_yeu',
  'y_kien',
  'han_xu_ly',
  'ngay_hoan_thanh',
  'ghi_chu'
] as const

type ScalarField = (typeof scalarFields)[number]

const relationIdFields = new Set<string>([
  'partner_id',
  'type_id',
  'urgency_id',
  'confidentiality_id',
  'delivery_id',
  'requirement_id',
  'department_id',
  'people_id'
])

const joinedFilterColumns: Record<string, string> = {
  partner_name: 'p.ten',
  type_name: 't.ten_loai',
  urgency_name: 'u.do_khan',
  confidentiality_name: 'c.do_mat',
  delivery_name: 'dl.hinh_thuc',
  requirement_name: 'r.ten',
  department_name: 'dep.ten_don_vi',
  don_vi_chu_tri: 'dep.ten_don_vi',
  people_name: 'pe.ho_ten'
}

const directSearchableColumns = new Set<string>(scalarFields)

const dateFields = new Set<ScalarField>([
  'ngay_den',
  'ngay_van_ban',
  'han_xu_ly',
  'ngay_hoan_thanh'
])

const numericScalarFields = new Set<ScalarField>(['so_den'])

const BASE_SELECT = `
  SELECT
    d.*,
    p.ten AS partner_name,
    t.ten_loai AS type_name,
    u.do_khan AS urgency_name,
    u.mau_sac AS urgency_color,
    u.so_ngay_xu_ly AS urgency_days,
    c.do_mat AS confidentiality_name,
    dl.hinh_thuc AS delivery_name,
    r.ten AS requirement_name,
    dep.ten_don_vi AS department_name,
    pe.ho_ten AS people_name
`

const BASE_JOINS = `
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

const KEYWORD_SEARCH_COLUMNS = [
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
  'u.do_khan',
  'c.do_mat',
  'dl.hinh_thuc',
  'r.ten',
  'dep.ten_don_vi',
  'pe.ho_ten'
] as const

interface SimpleCategoryConfig extends SimpleCategoryTableConfig {
  idField:
    | 'partner_id'
    | 'type_id'
    | 'urgency_id'
    | 'confidentiality_id'
    | 'delivery_id'
    | 'requirement_id'
    | 'department_id'
  nameField:
    | 'partner_name'
    | 'type_name'
    | 'urgency_name'
    | 'confidentiality_name'
    | 'delivery_name'
    | 'requirement_name'
    | 'department_name'
}

const SIMPLE_CATEGORY_CONFIGS: readonly SimpleCategoryConfig[] = [
  { idField: 'partner_id', nameField: 'partner_name', table: 'partners', labelColumn: 'ten' },
  { idField: 'type_id', nameField: 'type_name', table: 'document_types', labelColumn: 'ten_loai' },
  {
    idField: 'urgency_id',
    nameField: 'urgency_name',
    table: 'urgency_levels',
    labelColumn: 'do_khan'
  },
  {
    idField: 'confidentiality_id',
    nameField: 'confidentiality_name',
    table: 'confidentiality_levels',
    labelColumn: 'do_mat'
  },
  {
    idField: 'delivery_id',
    nameField: 'delivery_name',
    table: 'delivery_methods',
    labelColumn: 'hinh_thuc'
  },
  {
    idField: 'requirement_id',
    nameField: 'requirement_name',
    table: 'requirement',
    labelColumn: 'ten'
  },
  {
    idField: 'department_id',
    nameField: 'department_name',
    table: 'departments',
    labelColumn: 'ten_don_vi'
  }
] as const

function normalizeScalarValue(field: ScalarField, value: unknown): string | number | null {
  if (value === null || value === undefined) return null
  if (numericScalarFields.has(field)) {
    if (value === '') return null
    const parsed = typeof value === 'number' ? value : Number(value)
    return Number.isNaN(parsed) ? null : parsed
  }
  if (dateFields.has(field)) {
    const str = String(value).trim()
    return str === '' ? null : str
  }
  const str = String(value).trim()
  return str === '' ? null : str
}

async function resolveRelationsForSave(
  tx: Transaction,
  data: Partial<Omit<IncomingDocumentsData, 'id' | 'created_at'>>,
  options: { includeMissingAsNull: boolean; existingDocumentId?: number }
): Promise<Partial<Record<DocumentColumn, number | null>>> {
  const resolved: Partial<Record<DocumentColumn, number | null>> = {}

  for (const config of SIMPLE_CATEGORY_CONFIGS) {
    const rawId = data[config.idField]
    const rawName = data[config.nameField]
    const hasField = rawId !== undefined || rawName !== undefined

    if (!hasField) {
      if (options.includeMissingAsNull) {
        resolved[config.idField] = null
      }
      continue
    }

    const parsedId = parsePositiveId(rawId)
    if (parsedId !== null) {
      resolved[config.idField] = parsedId
      continue
    }

    const trimmedName = typeof rawName === 'string' ? rawName.trim() : ''
    if (trimmedName) {
      resolved[config.idField] = await resolveOrCreateSimpleCategory(tx, config, trimmedName)
    } else {
      resolved[config.idField] = null
    }
  }

  const hasPeopleField = data.people_id !== undefined || data.people_name !== undefined
  if (hasPeopleField) {
    const parsedPeopleId = parsePositiveId(data.people_id)
    if (parsedPeopleId !== null) {
      resolved.people_id = parsedPeopleId
    } else {
      const trimmedName = typeof data.people_name === 'string' ? data.people_name.trim() : ''
      if (trimmedName) {
        let effectiveDepartmentId: number | null = null
        if ('department_id' in resolved) {
          effectiveDepartmentId = resolved.department_id ?? null
        } else if (options.existingDocumentId !== undefined) {
          const currentDoc = await tx.query<{ department_id: number | null }>(
            'SELECT department_id FROM incoming_documents WHERE id = $1',
            [options.existingDocumentId]
          )
          effectiveDepartmentId = currentDoc.rows[0]?.department_id ?? null
        }
        resolved.people_id = await resolveOrCreatePerson(tx, trimmedName, {
          departmentId: effectiveDepartmentId,
          isSigner: false
        })
      } else {
        resolved.people_id = null
      }
    }
  } else if (options.includeMissingAsNull) {
    resolved.people_id = null
  }

  return resolved
}

async function fetchJoinedDocumentById(
  queryable: { query: Transaction['query'] },
  id: number
): Promise<IncomingDocumentsData | undefined> {
  const res = await queryable.query<IncomingDocumentsData>(
    `${BASE_SELECT} ${BASE_JOINS} WHERE d.id = $1`,
    [id]
  )
  return res.rows[0]
}

export function IncomingDocumentsRepo(): void {
  ipcMain.handle(
    IPC_CHANNELS.INCOMING_DOCUMENTS.GET_ALL,
    async (_, params?: DocumentListParams) => {
      try {
        const db = await getDb()
        const page = params?.page && params.page > 0 ? params.page : 1
        const limit = params?.limit && params.limit > 0 ? params.limit : 15
        const offset = (page - 1) * limit

        const conditions: string[] = []
        const filterParams: Array<string | number> = []

        const keyword = params?.keyword?.trim()
        if (keyword) {
          filterParams.push(`%${keyword}%`)
          const paramIdx = filterParams.length
          const keywordClause = `(${KEYWORD_SEARCH_COLUMNS.map(
            (column) => `CAST(${column} AS TEXT) ILIKE $${paramIdx}`
          ).join(' OR ')})`
          conditions.push(keywordClause)
        }

        for (const filter of params?.filters ?? []) {
          const rawValue = filter.value?.trim()
          if (!rawValue) continue

          if (filter.field === 'ngay_den_year') {
            const year = Number(rawValue)
            if (Number.isInteger(year)) {
              filterParams.push(year)
              conditions.push(`EXTRACT(YEAR FROM d.ngay_den) = $${filterParams.length}`)
            }
            continue
          }

          if (filter.field === 'ngay_den_month') {
            const month = Number(rawValue)
            if (Number.isInteger(month) && month >= 1 && month <= 12) {
              filterParams.push(month)
              conditions.push(`EXTRACT(MONTH FROM d.ngay_den) = $${filterParams.length}`)
            }
            continue
          }

          if (relationIdFields.has(filter.field)) {
            const idValue = parsePositiveId(rawValue)
            if (idValue !== null) {
              filterParams.push(idValue)
              conditions.push(`d.${filter.field} = $${filterParams.length}`)
            }
            continue
          }

          if (filter.field in joinedFilterColumns) {
            filterParams.push(`%${rawValue}%`)
            conditions.push(`${joinedFilterColumns[filter.field]} ILIKE $${filterParams.length}`)
            continue
          }

          if (directSearchableColumns.has(filter.field)) {
            filterParams.push(`%${rawValue}%`)
            conditions.push(`CAST(d.${filter.field} AS TEXT) ILIKE $${filterParams.length}`)
          }
        }

        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''

        const countQuery = `SELECT COUNT(*)::int AS total ${BASE_JOINS} ${whereClause}`
        const countRes = await db.query<{ total: number }>(countQuery, filterParams)
        const total = countRes.rows[0]?.total ?? 0

        const dataParams: Array<string | number> = [...filterParams, limit, offset]
        const dataQuery = `
          ${BASE_SELECT}
          ${BASE_JOINS}
          ${whereClause}
          ORDER BY COALESCE(d.ngay_den, d.created_at::date) DESC, d.id DESC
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
      return await fetchJoinedDocumentById(db, id)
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
        return await db.transaction(async (tx) => {
          const resolvedRelations = await resolveRelationsForSave(tx, data, {
            includeMissingAsNull: true
          })

          const values = documentColumns.map((column) => {
            if (column in resolvedRelations) {
              return resolvedRelations[column] ?? null
            }
            return normalizeScalarValue(column as ScalarField, data[column])
          })
          const placeholders = documentColumns.map((_, idx) => `$${idx + 1}`).join(', ')

          const inserted = await tx.query<{ id: number }>(
            `INSERT INTO incoming_documents (${documentColumns.join(', ')})
             VALUES (${placeholders})
             RETURNING id`,
            values
          )

          const createdId = inserted.rows[0]?.id
          if (!createdId) return undefined
          return await fetchJoinedDocumentById(tx, createdId)
        })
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
        return await db.transaction(async (tx) => {
          const resolvedRelations = await resolveRelationsForSave(tx, data, {
            includeMissingAsNull: false,
            existingDocumentId: id
          })

          const updates: Array<[DocumentColumn, string | number | null]> = []

          for (const field of scalarFields) {
            if (data[field] !== undefined) {
              updates.push([field, normalizeScalarValue(field, data[field])])
            }
          }

          for (const [column, value] of Object.entries(resolvedRelations) as Array<
            [DocumentColumn, number | null]
          >) {
            updates.push([column, value])
          }

          if (updates.length === 0) {
            return await fetchJoinedDocumentById(tx, id)
          }

          const setClause = updates.map(([field], idx) => `${field} = $${idx + 1}`).join(', ')
          const values: Array<string | number | null> = updates.map(([, value]) => value)
          values.push(id)

          const updated = await tx.query<{ id: number }>(
            `UPDATE incoming_documents
             SET ${setClause}
             WHERE id = $${values.length}
             RETURNING id`,
            values
          )

          const updatedId = updated.rows[0]?.id
          if (!updatedId) return undefined
          return await fetchJoinedDocumentById(tx, updatedId)
        })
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
