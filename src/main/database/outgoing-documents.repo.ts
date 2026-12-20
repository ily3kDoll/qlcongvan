import { type Transaction } from '@electric-sql/pglite'
import { ipcMain } from 'electron'
import { IPC_CHANNELS } from '../../shared/constants'
import { DocumentListParams, OutgoingDocumentsData } from '../../shared/type'
import {
  parsePositiveId,
  resolveOrCreatePerson,
  resolveOrCreateSimpleCategory,
  type SimpleCategoryTableConfig
} from './category-resolver'
import { getDb } from './db'

const documentColumns = [
  'so_di',
  'type_id',
  'so_ky_hieu',
  'ngay_ban_hanh',
  'trich_yeu',
  'department_id',
  'nguoi_ky_id',
  'kinh_gui',
  'noi_nhan',
  'urgency_id',
  'confidentiality_id',
  'delivery_id',
  'link_file',
  'ngay_gui',
  'so_ban',
  'ghi_chu'
] as const

type DocumentColumn = (typeof documentColumns)[number]

const scalarFields = [
  'so_di',
  'so_ky_hieu',
  'ngay_ban_hanh',
  'trich_yeu',
  'kinh_gui',
  'noi_nhan',
  'link_file',
  'ngay_gui',
  'so_ban',
  'ghi_chu'
] as const

type ScalarField = (typeof scalarFields)[number]

const relationIdFields = new Set<string>([
  'type_id',
  'department_id',
  'nguoi_ky_id',
  'urgency_id',
  'confidentiality_id',
  'delivery_id'
])

const joinedFilterColumns: Record<string, string> = {
  type_name: 't.ten_loai',
  department_name: 'dep.ten_don_vi',
  don_vi_chu_tri: 'dep.ten_don_vi',
  signer_name: 'pe.ho_ten',
  urgency_name: 'u.do_khan',
  confidentiality_name: 'c.do_mat',
  delivery_name: 'dl.hinh_thuc'
}

const directSearchableColumns = new Set<string>(scalarFields)
const dateFields = new Set<ScalarField>(['ngay_ban_hanh', 'ngay_gui'])
const numericScalarFields = new Set<ScalarField>(['so_di', 'so_ban'])

const BASE_SELECT = `
  SELECT
    d.*,
    t.ten_loai AS type_name,
    dep.ten_don_vi AS department_name,
    pe.ho_ten AS signer_name,
    u.do_khan AS urgency_name,
    u.mau_sac AS urgency_color,
    u.so_ngay_xu_ly AS urgency_days,
    c.do_mat AS confidentiality_name,
    dl.hinh_thuc AS delivery_name
`

const BASE_JOINS = `
  FROM outgoing_documents d
  LEFT JOIN document_types t ON t.id = d.type_id
  LEFT JOIN departments dep ON dep.id = d.department_id
  LEFT JOIN people pe ON pe.id = d.nguoi_ky_id
  LEFT JOIN urgency_levels u ON u.id = d.urgency_id
  LEFT JOIN confidentiality_levels c ON c.id = d.confidentiality_id
  LEFT JOIN delivery_methods dl ON dl.id = d.delivery_id
`

const KEYWORD_SEARCH_COLUMNS = [
  'd.so_di',
  'd.so_ky_hieu',
  'd.ngay_ban_hanh',
  'd.trich_yeu',
  'd.kinh_gui',
  'd.noi_nhan',
  'd.link_file',
  'd.ngay_gui',
  'd.so_ban',
  'd.ghi_chu',
  't.ten_loai',
  'dep.ten_don_vi',
  'pe.ho_ten',
  'u.do_khan',
  'c.do_mat',
  'dl.hinh_thuc'
] as const

interface OutgoingSimpleCategoryConfig extends SimpleCategoryTableConfig {
  idField: 'type_id' | 'department_id' | 'urgency_id' | 'confidentiality_id' | 'delivery_id'
  nameField:
    'type_name' | 'department_name' | 'urgency_name' | 'confidentiality_name' | 'delivery_name'
}

const SIMPLE_CATEGORY_CONFIGS: readonly OutgoingSimpleCategoryConfig[] = [
  { idField: 'type_id', nameField: 'type_name', table: 'document_types', labelColumn: 'ten_loai' },
  {
    idField: 'department_id',
    nameField: 'department_name',
    table: 'departments',
    labelColumn: 'ten_don_vi'
  },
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
  data: Partial<Omit<OutgoingDocumentsData, 'id' | 'created_at'>>,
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

  const hasSignerField = data.nguoi_ky_id !== undefined || data.signer_name !== undefined
  if (hasSignerField) {
    const parsedSignerId = parsePositiveId(data.nguoi_ky_id)
    if (parsedSignerId !== null) {
      resolved.nguoi_ky_id = parsedSignerId
    } else {
      const trimmedName = typeof data.signer_name === 'string' ? data.signer_name.trim() : ''
      if (trimmedName) {
        let effectiveDepartmentId: number | null = null
        if ('department_id' in resolved) {
          effectiveDepartmentId = resolved.department_id ?? null
        } else if (options.existingDocumentId !== undefined) {
          const currentDoc = await tx.query<{ department_id: number | null }>(
            'SELECT department_id FROM outgoing_documents WHERE id = $1',
            [options.existingDocumentId]
          )
          effectiveDepartmentId = currentDoc.rows[0]?.department_id ?? null
        }
        resolved.nguoi_ky_id = await resolveOrCreatePerson(tx, trimmedName, {
          departmentId: effectiveDepartmentId,
          isSigner: true
        })
      } else {
        resolved.nguoi_ky_id = null
      }
    }
  } else if (options.includeMissingAsNull) {
    resolved.nguoi_ky_id = null
  }

  return resolved
}

async function fetchJoinedDocumentById(
  queryable: { query: Transaction['query'] },
  id: number
): Promise<OutgoingDocumentsData | undefined> {
  const res = await queryable.query<OutgoingDocumentsData>(
    `${BASE_SELECT} ${BASE_JOINS} WHERE d.id = $1`,
    [id]
  )
  return res.rows[0]
}

export function OutgoingDocumentsRepo(): void {
  ipcMain.handle(
    IPC_CHANNELS.OUTGOING_DOCUMENTS.GET_ALL,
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

          if (filter.field === 'ngay_ban_hanh_year') {
            const year = Number(rawValue)
            if (Number.isInteger(year)) {
              filterParams.push(year)
              conditions.push(`EXTRACT(YEAR FROM d.ngay_ban_hanh) = $${filterParams.length}`)
            }
            continue
          }

          if (filter.field === 'ngay_ban_hanh_month') {
            const month = Number(rawValue)
            if (Number.isInteger(month) && month >= 1 && month <= 12) {
              filterParams.push(month)
              conditions.push(`EXTRACT(MONTH FROM d.ngay_ban_hanh) = $${filterParams.length}`)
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
          ORDER BY COALESCE(d.ngay_ban_hanh, d.created_at::date) DESC, d.id DESC
          LIMIT $${filterParams.length + 1} OFFSET $${filterParams.length + 2}
        `
        const dataRes = await db.query<OutgoingDocumentsData>(dataQuery, dataParams)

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
        console.error('Lỗi lấy danh sách văn bản đi:', error)
        throw error
      }
    }
  )

  ipcMain.handle(IPC_CHANNELS.OUTGOING_DOCUMENTS.GET_ONE, async (_, id: number) => {
    try {
      const db = await getDb()
      return await fetchJoinedDocumentById(db, id)
    } catch (error) {
      console.error('Lỗi lấy văn bản đi theo ID:', error)
      throw error
    }
  })

  ipcMain.handle(
    IPC_CHANNELS.OUTGOING_DOCUMENTS.CREATE,
    async (_, data: Omit<OutgoingDocumentsData, 'id' | 'created_at'>) => {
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
            `INSERT INTO outgoing_documents (${documentColumns.join(', ')})
             VALUES (${placeholders})
             RETURNING id`,
            values
          )

          const createdId = inserted.rows[0]?.id
          if (!createdId) return undefined
          return await fetchJoinedDocumentById(tx, createdId)
        })
      } catch (error) {
        console.error('Lỗi tạo văn bản đi:', error)
        throw error
      }
    }
  )

  ipcMain.handle(
    IPC_CHANNELS.OUTGOING_DOCUMENTS.UPDATE,
    async (
      _,
      {
        id,
        data
      }: {
        id: number
        data: Partial<Omit<OutgoingDocumentsData, 'id' | 'created_at'>>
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
            `UPDATE outgoing_documents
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
        console.error('Lỗi cập nhật văn bản đi:', error)
        throw error
      }
    }
  )

  ipcMain.handle(IPC_CHANNELS.OUTGOING_DOCUMENTS.DELETE_ONE, async (_, id: number) => {
    try {
      const db = await getDb()
      const res = await db.query('DELETE FROM outgoing_documents WHERE id = $1', [id])
      return { success: (res.affectedRows ?? 0) > 0, id }
    } catch (error) {
      console.error('Lỗi xóa văn bản đi:', error)
      throw error
    }
  })

  ipcMain.handle(IPC_CHANNELS.OUTGOING_DOCUMENTS.DELETE_MANY, async (_, ids: number[]) => {
    try {
      if (!ids.length) {
        return { success: false, count: 0 }
      }

      const db = await getDb()
      const res = await db.query('DELETE FROM outgoing_documents WHERE id = ANY($1::int[])', [ids])
      return { success: true, count: res.affectedRows ?? 0 }
    } catch (error) {
      console.error('Lỗi xóa nhiều văn bản đi:', error)
      throw error
    }
  })
}
