import { type Transaction } from '@electric-sql/pglite'
import { getUrgencyColorByDays } from '../../shared/urgency-color'

export interface SimpleCategoryTableConfig {
  table:
    | 'partners'
    | 'document_types'
    | 'urgency_levels'
    | 'confidentiality_levels'
    | 'delivery_methods'
    | 'requirement'
    | 'departments'
  labelColumn: 'ten' | 'ten_loai' | 'do_khan' | 'do_mat' | 'hinh_thuc' | 'ten_don_vi'
}

export function parsePositiveId(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null
  const parsed = typeof value === 'number' ? value : Number(value)
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null
}

export async function resolveOrCreateSimpleCategory(
  tx: Transaction,
  config: SimpleCategoryTableConfig,
  rawLabel: string
): Promise<number | null> {
  const label = rawLabel.trim()
  if (!label) return null

  const existing = await tx.query<{ id: number; deleted_at: string | null }>(
    `SELECT id, deleted_at
     FROM ${config.table}
     WHERE LOWER(TRIM(${config.labelColumn})) = LOWER(TRIM($1))
     ORDER BY (deleted_at IS NULL) DESC, id ASC
     LIMIT 1`,
    [label]
  )

  if (existing.rows[0]) {
    if (existing.rows[0].deleted_at !== null) {
      await tx.query(`UPDATE ${config.table} SET deleted_at = NULL WHERE id = $1`, [
        existing.rows[0].id
      ])
    }
    return existing.rows[0].id
  }

  const createdAt = new Date().toISOString()
  if (config.table === 'urgency_levels') {
    const inserted = await tx.query<{ id: number }>(
      `INSERT INTO urgency_levels (do_khan, so_ngay_xu_ly, mau_sac, created_at)
       VALUES ($1, 0, $2, $3)
       RETURNING id`,
      [label, getUrgencyColorByDays(0), createdAt]
    )
    return inserted.rows[0]?.id ?? null
  }

  const inserted = await tx.query<{ id: number }>(
    `INSERT INTO ${config.table} (${config.labelColumn}, created_at)
     VALUES ($1, $2)
     RETURNING id`,
    [label, createdAt]
  )
  return inserted.rows[0]?.id ?? null
}

export interface ResolvePersonOptions {
  departmentId: number | null
  isSigner?: boolean
}

export async function resolveOrCreatePerson(
  tx: Transaction,
  rawLabel: string,
  options: ResolvePersonOptions
): Promise<number | null> {
  const label = rawLabel.trim()
  if (!label) return null

  const preferSigner = Boolean(options.isSigner)

  const existing = await tx.query<{ id: number; deleted_at: string | null }>(
    `SELECT id, deleted_at
     FROM people
     WHERE LOWER(TRIM(ho_ten)) = LOWER(TRIM($1))
     ORDER BY
       (deleted_at IS NULL) DESC,
       CASE WHEN $3::boolean AND is_signer THEN 0 ELSE 1 END,
       CASE WHEN $2::int IS NOT NULL AND department_id = $2::int THEN 0 ELSE 1 END,
       id ASC
     LIMIT 1`,
    [label, options.departmentId, preferSigner]
  )

  if (existing.rows[0]) {
    if (existing.rows[0].deleted_at !== null) {
      await tx.query('UPDATE people SET deleted_at = NULL WHERE id = $1', [existing.rows[0].id])
    }
    return existing.rows[0].id
  }

  const inserted = await tx.query<{ id: number }>(
    `INSERT INTO people (ho_ten, department_id, is_signer, is_active, created_at)
     VALUES ($1, $2, $3, TRUE, $4)
     RETURNING id`,
    [label, options.departmentId, preferSigner, new Date().toISOString()]
  )
  return inserted.rows[0]?.id ?? null
}
