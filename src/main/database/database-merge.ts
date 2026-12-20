import { PGlite, type Transaction } from '@electric-sql/pglite'
import fs from 'fs'
import { type DatabaseMergeEntityStats, type DatabaseMergeSummary } from '../../shared/type'
import { getUrgencyColorByDays } from '../../shared/urgency-color'

export type DatabaseInitializer = (db: PGlite) => Promise<void>

const EXPECTED_APP_TABLES = new Set([
  'confidentiality_levels',
  'delivery_methods',
  'departments',
  'partners',
  'requirement',
  'people',
  'document_types',
  'urgency_levels',
  'incoming_documents',
  'outgoing_documents'
])

interface BaseCatalogRow {
  id: number
  created_at: string | null
  deleted_at: string | null
}

interface ConfidentialityRow extends BaseCatalogRow {
  do_mat: string
}

interface DeliveryMethodRow extends BaseCatalogRow {
  hinh_thuc: string
}

interface DepartmentRow extends BaseCatalogRow {
  ten_don_vi: string
  viet_tat: string | null
  email: string | null
}

interface PartnerRow extends BaseCatalogRow {
  ten: string
}

interface RequirementRow extends BaseCatalogRow {
  ten: string
}

interface DocumentTypeRow extends BaseCatalogRow {
  ten_loai: string
  viet_tat: string | null
  so_di_cuoi_truoc: number | null
  mau_van_ban_url: string | null
  is_active: boolean | null
}

interface UrgencyLevelRow extends BaseCatalogRow {
  do_khan: string
  so_ngay_xu_ly: number | null
  mau_sac: string | null
}

interface PersonRow extends BaseCatalogRow {
  ho_ten: string
  chuc_vu: string | null
  email: string | null
  department_id: number | null
  is_signer: boolean | null
  is_active: boolean | null
}

interface IncomingDocumentRow {
  id: number
  so_den: number | null
  ngay_den: string | null
  partner_id: number | null
  so_ky_hieu_goc: string | null
  ngay_van_ban: string | null
  type_id: number | null
  trich_yeu: string | null
  urgency_id: number | null
  confidentiality_id: number | null
  delivery_id: number | null
  requirement_id: number | null
  y_kien: string | null
  department_id: number | null
  people_id: number | null
  han_xu_ly: string | null
  ngay_hoan_thanh: string | null
  ghi_chu: string | null
  created_at: string | null
}

interface OutgoingDocumentRow {
  id: number
  so_di: number | null
  so_ky_hieu: string | null
  ngay_ban_hanh: string | null
  type_id: number | null
  trich_yeu: string | null
  department_id: number | null
  nguoi_ky_id: number | null
  urgency_id: number | null
  confidentiality_id: number | null
  link_file: string | null
  noi_nhan: string | null
  kinh_gui: string | null
  delivery_id: number | null
  ngay_gui: string | null
  so_ban: number | null
  ghi_chu: string | null
  created_at: string | null
}

function createEmptyStats(): DatabaseMergeEntityStats {
  return { added: 0, skipped: 0, restored: 0 }
}

function normalizeKey(value: string | null | undefined): string {
  return (value ?? '').trim().toLowerCase()
}

function normalizeOptionalString(value: string | null | undefined): string | null {
  if (value === null || value === undefined) return null
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

function normalizeTextForFingerprint(value: string | null | undefined): string {
  return (value ?? '').trim()
}

function normalizeDateForFingerprint(value: string | null | undefined): string {
  if (!value) return ''
  return String(value).slice(0, 10)
}

function resolveTimestamp(value: string | null | undefined): string {
  return value && String(value).trim() ? value : new Date().toISOString()
}

interface CatalogMergeState<TRow extends BaseCatalogRow> {
  table: string
  stats: DatabaseMergeEntityStats
  idMap: Map<number, number>
  restorableTargetIds: Set<number>
  usedTargetIds: Set<number>
  deferredDeletedSourceRows: Map<number, TRow>
  peekTargetId: (sourceId: number | null | undefined) => number | string | null
  ensureTargetId: (sourceId: number | null | undefined) => Promise<number | null>
  restoreUsedSoftDeleted: () => Promise<void>
}

interface SimpleCatalogMergerOptions<TRow extends BaseCatalogRow> {
  sourceDb: PGlite
  tx: Transaction
  table:
    | 'confidentiality_levels'
    | 'delivery_methods'
    | 'departments'
    | 'partners'
    | 'requirement'
    | 'document_types'
    | 'urgency_levels'
  getKey: (row: TRow) => string
  insertRow: (tx: Transaction, row: TRow) => Promise<number>
}

async function prepareSimpleCatalogMerge<TRow extends BaseCatalogRow>(
  options: SimpleCatalogMergerOptions<TRow>
): Promise<CatalogMergeState<TRow>> {
  const { sourceDb, tx, table, getKey, insertRow } = options
  const stats = createEmptyStats()
  const idMap = new Map<number, number>()
  const restorableTargetIds = new Set<number>()
  const usedTargetIds = new Set<number>()
  const deferredDeletedSourceRows = new Map<number, TRow>()

  const targetRes = await tx.query<TRow>(
    `SELECT * FROM ${table} ORDER BY (deleted_at IS NULL) DESC, id ASC`
  )
  const targetByKey = new Map<string, { id: number; deleted_at: string | null }>()
  for (const row of targetRes.rows) {
    const key = normalizeKey(getKey(row))
    if (key && !targetByKey.has(key)) {
      targetByKey.set(key, { id: row.id, deleted_at: row.deleted_at })
    }
  }

  const sourceRes = await sourceDb.query<TRow>(`SELECT * FROM ${table} ORDER BY id ASC`)
  for (const sourceRow of sourceRes.rows) {
    const key = normalizeKey(getKey(sourceRow))
    if (!key) continue

    const existing = targetByKey.get(key)
    if (existing) {
      idMap.set(sourceRow.id, existing.id)
      if (sourceRow.deleted_at === null) {
        stats.skipped += 1
        if (existing.deleted_at !== null) {
          restorableTargetIds.add(existing.id)
        }
      }
      continue
    }

    if (sourceRow.deleted_at === null) {
      const insertedId = await insertRow(tx, sourceRow)
      targetByKey.set(key, { id: insertedId, deleted_at: null })
      idMap.set(sourceRow.id, insertedId)
      stats.added += 1
    } else {
      deferredDeletedSourceRows.set(sourceRow.id, sourceRow)
    }
  }

  const peekTargetId = (sourceId: number | null | undefined): number | string | null => {
    if (sourceId === null || sourceId === undefined) return null
    const mapped = idMap.get(sourceId)
    if (mapped !== undefined) return mapped
    if (deferredDeletedSourceRows.has(sourceId)) return `deferred:${table}:${sourceId}`
    return null
  }

  const ensureTargetId = async (sourceId: number | null | undefined): Promise<number | null> => {
    if (sourceId === null || sourceId === undefined) return null
    const mapped = idMap.get(sourceId)
    if (mapped !== undefined) {
      usedTargetIds.add(mapped)
      return mapped
    }

    const deferred = deferredDeletedSourceRows.get(sourceId)
    if (!deferred) return null

    const key = normalizeKey(getKey(deferred))
    const existing = targetByKey.get(key)
    if (existing) {
      idMap.set(sourceId, existing.id)
      deferredDeletedSourceRows.delete(sourceId)
      usedTargetIds.add(existing.id)
      return existing.id
    }

    const insertedId = await insertRow(tx, deferred)
    targetByKey.set(key, { id: insertedId, deleted_at: deferred.deleted_at })
    idMap.set(sourceId, insertedId)
    deferredDeletedSourceRows.delete(sourceId)
    usedTargetIds.add(insertedId)
    return insertedId
  }

  const restoreUsedSoftDeleted = async (): Promise<void> => {
    for (const targetId of usedTargetIds) {
      if (!restorableTargetIds.has(targetId)) continue
      await tx.query(`UPDATE ${table} SET deleted_at = NULL WHERE id = $1`, [targetId])
      stats.restored += 1
      if (stats.skipped > 0) {
        stats.skipped -= 1
      }
    }
  }

  return {
    table,
    stats,
    idMap,
    restorableTargetIds,
    usedTargetIds,
    deferredDeletedSourceRows,
    peekTargetId,
    ensureTargetId,
    restoreUsedSoftDeleted
  }
}

interface PeopleMergeState extends CatalogMergeState<PersonRow> {
  targetDepartmentByPersonId: Map<number, number | null>
}

async function preparePeopleMerge(
  sourceDb: PGlite,
  tx: Transaction,
  departments: CatalogMergeState<DepartmentRow>
): Promise<PeopleMergeState> {
  const stats = createEmptyStats()
  const idMap = new Map<number, number>()
  const restorableTargetIds = new Set<number>()
  const usedTargetIds = new Set<number>()
  const deferredDeletedSourceRows = new Map<number, PersonRow>()
  const targetDepartmentByPersonId = new Map<number, number | null>()

  const targetRes = await tx.query<PersonRow>(
    'SELECT * FROM people ORDER BY (deleted_at IS NULL) DESC, id ASC'
  )

  const targetByEmail = new Map<string, PersonRow>()
  const targetByNameDept = new Map<string, PersonRow[]>()

  const indexTargetPerson = (person: PersonRow): void => {
    targetDepartmentByPersonId.set(person.id, person.department_id ?? null)
    const emailKey = normalizeKey(person.email)
    if (emailKey && !targetByEmail.has(emailKey)) {
      targetByEmail.set(emailKey, person)
    }
    const nameDeptKey = `${normalizeKey(person.ho_ten)}::${person.department_id ?? 'null'}`
    const bucket = targetByNameDept.get(nameDeptKey)
    if (bucket) {
      bucket.push(person)
    } else {
      targetByNameDept.set(nameDeptKey, [person])
    }
  }

  for (const row of targetRes.rows) {
    indexTargetPerson(row)
  }

  const findMatchingTargetPerson = (
    sourceRow: PersonRow,
    mappedDepartmentId: number | null
  ): PersonRow | undefined => {
    const sourceEmailKey = normalizeKey(sourceRow.email)
    if (sourceEmailKey) {
      const emailMatch = targetByEmail.get(sourceEmailKey)
      if (emailMatch) return emailMatch
    }

    const nameDeptKey = `${normalizeKey(sourceRow.ho_ten)}::${mappedDepartmentId ?? 'null'}`
    const candidates = targetByNameDept.get(nameDeptKey) ?? []
    return candidates.find((candidate) => {
      const candidateEmailKey = normalizeKey(candidate.email)
      return !sourceEmailKey || !candidateEmailKey || sourceEmailKey === candidateEmailKey
    })
  }

  const insertPerson = async (
    sourceRow: PersonRow,
    mappedDepartmentId: number | null
  ): Promise<PersonRow> => {
    const email = normalizeOptionalString(sourceRow.email)
    const inserted = await tx.query<PersonRow>(
      `INSERT INTO people (
        ho_ten, chuc_vu, email, department_id, is_signer, is_active, created_at, deleted_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *`,
      [
        sourceRow.ho_ten.trim(),
        sourceRow.chuc_vu ?? null,
        email,
        mappedDepartmentId,
        Boolean(sourceRow.is_signer),
        sourceRow.is_active !== undefined && sourceRow.is_active !== null
          ? Boolean(sourceRow.is_active)
          : true,
        resolveTimestamp(sourceRow.created_at),
        sourceRow.deleted_at ?? null
      ]
    )
    const created = inserted.rows[0]
    indexTargetPerson(created)
    return created
  }

  const sourceRes = await sourceDb.query<PersonRow>('SELECT * FROM people ORDER BY id ASC')
  for (const sourceRow of sourceRes.rows) {
    const hoTenKey = normalizeKey(sourceRow.ho_ten)
    if (!hoTenKey) continue

    const peekDept = departments.peekTargetId(sourceRow.department_id)
    const existingMappedDeptId = typeof peekDept === 'number' ? peekDept : null
    const existing = findMatchingTargetPerson(sourceRow, existingMappedDeptId)

    if (existing) {
      idMap.set(sourceRow.id, existing.id)
      if (sourceRow.deleted_at === null) {
        stats.skipped += 1
        if (existing.deleted_at !== null) {
          restorableTargetIds.add(existing.id)
        }
      }
      continue
    }

    if (sourceRow.deleted_at === null) {
      const ensuredDeptId = await departments.ensureTargetId(sourceRow.department_id)
      const created = await insertPerson(sourceRow, ensuredDeptId)
      idMap.set(sourceRow.id, created.id)
      stats.added += 1
    } else {
      deferredDeletedSourceRows.set(sourceRow.id, sourceRow)
    }
  }

  const peekTargetId = (sourceId: number | null | undefined): number | string | null => {
    if (sourceId === null || sourceId === undefined) return null
    const mapped = idMap.get(sourceId)
    if (mapped !== undefined) return mapped
    if (deferredDeletedSourceRows.has(sourceId)) return `deferred:people:${sourceId}`
    return null
  }

  const ensureTargetId = async (sourceId: number | null | undefined): Promise<number | null> => {
    if (sourceId === null || sourceId === undefined) return null
    const mapped = idMap.get(sourceId)
    if (mapped !== undefined) {
      usedTargetIds.add(mapped)
      const deptId = targetDepartmentByPersonId.get(mapped)
      if (deptId !== null && deptId !== undefined) {
        departments.usedTargetIds.add(deptId)
      }
      return mapped
    }

    const deferred = deferredDeletedSourceRows.get(sourceId)
    if (!deferred) return null

    const ensuredDeptId = await departments.ensureTargetId(deferred.department_id)
    const existing = findMatchingTargetPerson(deferred, ensuredDeptId)
    if (existing) {
      idMap.set(sourceId, existing.id)
      deferredDeletedSourceRows.delete(sourceId)
      usedTargetIds.add(existing.id)
      const deptId = targetDepartmentByPersonId.get(existing.id)
      if (deptId !== null && deptId !== undefined) {
        departments.usedTargetIds.add(deptId)
      }
      return existing.id
    }

    const created = await insertPerson(deferred, ensuredDeptId)
    idMap.set(sourceId, created.id)
    deferredDeletedSourceRows.delete(sourceId)
    usedTargetIds.add(created.id)
    return created.id
  }

  const restoreUsedSoftDeleted = async (): Promise<void> => {
    for (const targetId of usedTargetIds) {
      if (!restorableTargetIds.has(targetId)) continue
      await tx.query('UPDATE people SET deleted_at = NULL WHERE id = $1', [targetId])
      stats.restored += 1
      if (stats.skipped > 0) {
        stats.skipped -= 1
      }
    }
  }

  return {
    table: 'people',
    stats,
    idMap,
    restorableTargetIds,
    usedTargetIds,
    deferredDeletedSourceRows,
    targetDepartmentByPersonId,
    peekTargetId,
    ensureTargetId,
    restoreUsedSoftDeleted
  }
}

function buildIncomingFingerprint(row: {
  ngay_den: string | null
  partner_id: number | string | null
  so_ky_hieu_goc: string | null
  ngay_van_ban: string | null
  type_id: number | string | null
  trich_yeu: string | null
  urgency_id: number | string | null
  confidentiality_id: number | string | null
  delivery_id: number | string | null
  requirement_id: number | string | null
  y_kien: string | null
  department_id: number | string | null
  people_id: number | string | null
  han_xu_ly: string | null
  ngay_hoan_thanh: string | null
  ghi_chu: string | null
}): string {
  return JSON.stringify([
    normalizeDateForFingerprint(row.ngay_den),
    row.partner_id ?? null,
    normalizeTextForFingerprint(row.so_ky_hieu_goc),
    normalizeDateForFingerprint(row.ngay_van_ban),
    row.type_id ?? null,
    normalizeTextForFingerprint(row.trich_yeu),
    row.urgency_id ?? null,
    row.confidentiality_id ?? null,
    row.delivery_id ?? null,
    row.requirement_id ?? null,
    normalizeTextForFingerprint(row.y_kien),
    row.department_id ?? null,
    row.people_id ?? null,
    normalizeDateForFingerprint(row.han_xu_ly),
    normalizeDateForFingerprint(row.ngay_hoan_thanh),
    normalizeTextForFingerprint(row.ghi_chu)
  ])
}

function buildOutgoingFingerprint(row: {
  so_di: number | null
  ngay_ban_hanh: string | null
  type_id: number | string | null
  trich_yeu: string | null
  department_id: number | string | null
  nguoi_ky_id: number | string | null
  urgency_id: number | string | null
  confidentiality_id: number | string | null
  link_file: string | null
  noi_nhan: string | null
  kinh_gui: string | null
  delivery_id: number | string | null
  ngay_gui: string | null
  so_ban: number | null
  ghi_chu: string | null
}): string {
  return JSON.stringify([
    row.so_di ?? null,
    normalizeDateForFingerprint(row.ngay_ban_hanh),
    row.type_id ?? null,
    normalizeTextForFingerprint(row.trich_yeu),
    row.department_id ?? null,
    row.nguoi_ky_id ?? null,
    row.urgency_id ?? null,
    row.confidentiality_id ?? null,
    normalizeTextForFingerprint(row.link_file),
    normalizeTextForFingerprint(row.noi_nhan),
    normalizeTextForFingerprint(row.kinh_gui),
    row.delivery_id ?? null,
    normalizeDateForFingerprint(row.ngay_gui),
    row.so_ban ?? null,
    normalizeTextForFingerprint(row.ghi_chu)
  ])
}

export async function openBackupArchive(
  sourceFilePath: string,
  parsers: Record<number, (value: string) => unknown>,
  initSchema: DatabaseInitializer
): Promise<PGlite> {
  const fileBuffer = fs.readFileSync(sourceFilePath)
  const tarBlob = new Blob([fileBuffer])

  let sourceDb: PGlite | null = null
  try {
    sourceDb = new PGlite({
      loadDataDir: tarBlob,
      parsers
    })
    await sourceDb.waitReady

    const tableRes = await sourceDb.query<{ table_name: string }>(
      `SELECT table_name
       FROM information_schema.tables
       WHERE table_schema = 'public'`
    )
    const hasKnownTable = tableRes.rows.some((row) => EXPECTED_APP_TABLES.has(row.table_name))
    if (!hasKnownTable) {
      throw new Error('File sao lưu không chứa cấu trúc dữ liệu hợp lệ của ứng dụng.')
    }

    await initSchema(sourceDb)
    return sourceDb
  } catch (error) {
    if (sourceDb) {
      try {
        await sourceDb.close()
      } catch {
        // Bỏ qua lỗi khi đóng instance tạm
      }
    }
    throw error
  }
}

export async function validateBackupArchive(
  sourceFilePath: string,
  parsers: Record<number, (value: string) => unknown>,
  initSchema: DatabaseInitializer
): Promise<void> {
  const sourceDb = await openBackupArchive(sourceFilePath, parsers, initSchema)
  await sourceDb.close()
}

export async function mergeDatabaseFromPGlite(
  sourceDb: PGlite,
  targetDb: PGlite
): Promise<DatabaseMergeSummary> {
  return await targetDb.transaction(async (tx) => {
    const confidentialityLevels = await prepareSimpleCatalogMerge<ConfidentialityRow>({
      sourceDb,
      tx,
      table: 'confidentiality_levels',
      getKey: (row) => row.do_mat,
      insertRow: async (trx, row) => {
        const res = await trx.query<{ id: number }>(
          `INSERT INTO confidentiality_levels (do_mat, created_at, deleted_at)
           VALUES ($1, $2, $3)
           RETURNING id`,
          [row.do_mat.trim(), resolveTimestamp(row.created_at), row.deleted_at ?? null]
        )
        return res.rows[0].id
      }
    })

    const deliveryMethods = await prepareSimpleCatalogMerge<DeliveryMethodRow>({
      sourceDb,
      tx,
      table: 'delivery_methods',
      getKey: (row) => row.hinh_thuc,
      insertRow: async (trx, row) => {
        const res = await trx.query<{ id: number }>(
          `INSERT INTO delivery_methods (hinh_thuc, created_at, deleted_at)
           VALUES ($1, $2, $3)
           RETURNING id`,
          [row.hinh_thuc.trim(), resolveTimestamp(row.created_at), row.deleted_at ?? null]
        )
        return res.rows[0].id
      }
    })

    const departments = await prepareSimpleCatalogMerge<DepartmentRow>({
      sourceDb,
      tx,
      table: 'departments',
      getKey: (row) => row.ten_don_vi,
      insertRow: async (trx, row) => {
        const res = await trx.query<{ id: number }>(
          `INSERT INTO departments (ten_don_vi, viet_tat, email, created_at, deleted_at)
           VALUES ($1, $2, $3, $4, $5)
           RETURNING id`,
          [
            row.ten_don_vi.trim(),
            row.viet_tat ?? null,
            row.email ?? null,
            resolveTimestamp(row.created_at),
            row.deleted_at ?? null
          ]
        )
        return res.rows[0].id
      }
    })

    const partners = await prepareSimpleCatalogMerge<PartnerRow>({
      sourceDb,
      tx,
      table: 'partners',
      getKey: (row) => row.ten,
      insertRow: async (trx, row) => {
        const res = await trx.query<{ id: number }>(
          `INSERT INTO partners (ten, created_at, deleted_at)
           VALUES ($1, $2, $3)
           RETURNING id`,
          [row.ten.trim(), resolveTimestamp(row.created_at), row.deleted_at ?? null]
        )
        return res.rows[0].id
      }
    })

    const requirements = await prepareSimpleCatalogMerge<RequirementRow>({
      sourceDb,
      tx,
      table: 'requirement',
      getKey: (row) => row.ten,
      insertRow: async (trx, row) => {
        const res = await trx.query<{ id: number }>(
          `INSERT INTO requirement (ten, created_at, deleted_at)
           VALUES ($1, $2, $3)
           RETURNING id`,
          [row.ten.trim(), resolveTimestamp(row.created_at), row.deleted_at ?? null]
        )
        return res.rows[0].id
      }
    })

    const documentTypes = await prepareSimpleCatalogMerge<DocumentTypeRow>({
      sourceDb,
      tx,
      table: 'document_types',
      getKey: (row) => row.ten_loai,
      insertRow: async (trx, row) => {
        const res = await trx.query<{ id: number }>(
          `INSERT INTO document_types (
            ten_loai, viet_tat, so_di_cuoi_truoc, mau_van_ban_url, is_active, created_at, deleted_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7)
          RETURNING id`,
          [
            row.ten_loai.trim(),
            row.viet_tat ?? null,
            Number.isFinite(Number(row.so_di_cuoi_truoc)) ? Number(row.so_di_cuoi_truoc) : 0,
            row.mau_van_ban_url ?? null,
            row.is_active !== undefined && row.is_active !== null ? Boolean(row.is_active) : true,
            resolveTimestamp(row.created_at),
            row.deleted_at ?? null
          ]
        )
        return res.rows[0].id
      }
    })

    const urgencyLevels = await prepareSimpleCatalogMerge<UrgencyLevelRow>({
      sourceDb,
      tx,
      table: 'urgency_levels',
      getKey: (row) => row.do_khan,
      insertRow: async (trx, row) => {
        const days = Math.max(
          0,
          Number.isFinite(Number(row.so_ngay_xu_ly)) ? Number(row.so_ngay_xu_ly) : 0
        )
        const color = normalizeOptionalString(row.mau_sac) ?? getUrgencyColorByDays(days)
        const res = await trx.query<{ id: number }>(
          `INSERT INTO urgency_levels (do_khan, so_ngay_xu_ly, mau_sac, created_at, deleted_at)
           VALUES ($1, $2, $3, $4, $5)
           RETURNING id`,
          [
            row.do_khan.trim(),
            days,
            color,
            resolveTimestamp(row.created_at),
            row.deleted_at ?? null
          ]
        )
        return res.rows[0].id
      }
    })

    const people = await preparePeopleMerge(sourceDb, tx, departments)

    // --- Merge incoming_documents ---
    const incomingStats = createEmptyStats()
    const targetIncomingRes = await tx.query<IncomingDocumentRow>(
      'SELECT * FROM incoming_documents'
    )
    const existingSoDen = new Set<number>()
    const existingNullIncomingFingerprints = new Set<string>()

    for (const row of targetIncomingRes.rows) {
      if (row.so_den !== null && row.so_den !== undefined) {
        existingSoDen.add(row.so_den)
      } else {
        existingNullIncomingFingerprints.add(buildIncomingFingerprint(row))
      }
    }

    const sourceIncomingRes = await sourceDb.query<IncomingDocumentRow>(
      'SELECT * FROM incoming_documents ORDER BY id ASC'
    )
    for (const row of sourceIncomingRes.rows) {
      const hasSoDen = row.so_den !== null && row.so_den !== undefined
      if (hasSoDen) {
        if (existingSoDen.has(row.so_den!)) {
          incomingStats.skipped += 1
          continue
        }
      } else {
        const peekFingerprint = buildIncomingFingerprint({
          ngay_den: row.ngay_den,
          partner_id: partners.peekTargetId(row.partner_id),
          so_ky_hieu_goc: row.so_ky_hieu_goc,
          ngay_van_ban: row.ngay_van_ban,
          type_id: documentTypes.peekTargetId(row.type_id),
          trich_yeu: row.trich_yeu,
          urgency_id: urgencyLevels.peekTargetId(row.urgency_id),
          confidentiality_id: confidentialityLevels.peekTargetId(row.confidentiality_id),
          delivery_id: deliveryMethods.peekTargetId(row.delivery_id),
          requirement_id: requirements.peekTargetId(row.requirement_id),
          y_kien: row.y_kien,
          department_id: departments.peekTargetId(row.department_id),
          people_id: people.peekTargetId(row.people_id),
          han_xu_ly: row.han_xu_ly,
          ngay_hoan_thanh: row.ngay_hoan_thanh,
          ghi_chu: row.ghi_chu
        })
        if (existingNullIncomingFingerprints.has(peekFingerprint)) {
          incomingStats.skipped += 1
          continue
        }
      }

      const partnerId = await partners.ensureTargetId(row.partner_id)
      const typeId = await documentTypes.ensureTargetId(row.type_id)
      const urgencyId = await urgencyLevels.ensureTargetId(row.urgency_id)
      const confidentialityId = await confidentialityLevels.ensureTargetId(row.confidentiality_id)
      const deliveryId = await deliveryMethods.ensureTargetId(row.delivery_id)
      const requirementId = await requirements.ensureTargetId(row.requirement_id)
      const departmentId = await departments.ensureTargetId(row.department_id)
      const peopleId = await people.ensureTargetId(row.people_id)

      await tx.query(
        `INSERT INTO incoming_documents (
          so_den, ngay_den, partner_id, so_ky_hieu_goc, ngay_van_ban, type_id,
          trich_yeu, urgency_id, confidentiality_id, delivery_id, requirement_id,
          y_kien, department_id, people_id, han_xu_ly, ngay_hoan_thanh, ghi_chu, created_at
        ) VALUES (
          $1, $2, $3, $4, $5, $6,
          $7, $8, $9, $10, $11,
          $12, $13, $14, $15, $16, $17, $18
        )`,
        [
          row.so_den ?? null,
          row.ngay_den ?? null,
          partnerId,
          row.so_ky_hieu_goc ?? null,
          row.ngay_van_ban ?? null,
          typeId,
          row.trich_yeu ?? null,
          urgencyId,
          confidentialityId,
          deliveryId,
          requirementId,
          row.y_kien ?? null,
          departmentId,
          peopleId,
          row.han_xu_ly ?? null,
          row.ngay_hoan_thanh ?? null,
          row.ghi_chu ?? null,
          resolveTimestamp(row.created_at)
        ]
      )

      if (hasSoDen) {
        existingSoDen.add(row.so_den!)
      } else {
        existingNullIncomingFingerprints.add(
          buildIncomingFingerprint({
            ngay_den: row.ngay_den,
            partner_id: partnerId,
            so_ky_hieu_goc: row.so_ky_hieu_goc,
            ngay_van_ban: row.ngay_van_ban,
            type_id: typeId,
            trich_yeu: row.trich_yeu,
            urgency_id: urgencyId,
            confidentiality_id: confidentialityId,
            delivery_id: deliveryId,
            requirement_id: requirementId,
            y_kien: row.y_kien,
            department_id: departmentId,
            people_id: peopleId,
            han_xu_ly: row.han_xu_ly,
            ngay_hoan_thanh: row.ngay_hoan_thanh,
            ghi_chu: row.ghi_chu
          })
        )
      }
      incomingStats.added += 1
    }

    // --- Merge outgoing_documents ---
    const outgoingStats = createEmptyStats()
    const targetOutgoingRes = await tx.query<OutgoingDocumentRow>(
      'SELECT * FROM outgoing_documents'
    )
    const existingSoKyHieu = new Set<string>()
    const existingNullOutgoingFingerprints = new Set<string>()

    for (const row of targetOutgoingRes.rows) {
      const normalizedKey = normalizeKey(row.so_ky_hieu)
      if (normalizedKey) {
        existingSoKyHieu.add(normalizedKey)
      } else {
        existingNullOutgoingFingerprints.add(buildOutgoingFingerprint(row))
      }
    }

    const sourceOutgoingRes = await sourceDb.query<OutgoingDocumentRow>(
      'SELECT * FROM outgoing_documents ORDER BY id ASC'
    )
    for (const row of sourceOutgoingRes.rows) {
      const trimmedSoKyHieu = normalizeOptionalString(row.so_ky_hieu)
      const normalizedSoKyHieu = normalizeKey(trimmedSoKyHieu)

      if (normalizedSoKyHieu) {
        if (existingSoKyHieu.has(normalizedSoKyHieu)) {
          outgoingStats.skipped += 1
          continue
        }
      } else {
        const peekFingerprint = buildOutgoingFingerprint({
          so_di: row.so_di,
          ngay_ban_hanh: row.ngay_ban_hanh,
          type_id: documentTypes.peekTargetId(row.type_id),
          trich_yeu: row.trich_yeu,
          department_id: departments.peekTargetId(row.department_id),
          nguoi_ky_id: people.peekTargetId(row.nguoi_ky_id),
          urgency_id: urgencyLevels.peekTargetId(row.urgency_id),
          confidentiality_id: confidentialityLevels.peekTargetId(row.confidentiality_id),
          link_file: row.link_file,
          noi_nhan: row.noi_nhan,
          kinh_gui: row.kinh_gui,
          delivery_id: deliveryMethods.peekTargetId(row.delivery_id),
          ngay_gui: row.ngay_gui,
          so_ban: row.so_ban,
          ghi_chu: row.ghi_chu
        })
        if (existingNullOutgoingFingerprints.has(peekFingerprint)) {
          outgoingStats.skipped += 1
          continue
        }
      }

      const typeId = await documentTypes.ensureTargetId(row.type_id)
      const departmentId = await departments.ensureTargetId(row.department_id)
      const nguoiKyId = await people.ensureTargetId(row.nguoi_ky_id)
      const urgencyId = await urgencyLevels.ensureTargetId(row.urgency_id)
      const confidentialityId = await confidentialityLevels.ensureTargetId(row.confidentiality_id)
      const deliveryId = await deliveryMethods.ensureTargetId(row.delivery_id)

      await tx.query(
        `INSERT INTO outgoing_documents (
          so_di, so_ky_hieu, ngay_ban_hanh, type_id, trich_yeu,
          department_id, nguoi_ky_id, urgency_id, confidentiality_id, link_file,
          noi_nhan, kinh_gui, delivery_id, ngay_gui, so_ban, ghi_chu, created_at
        ) VALUES (
          $1, $2, $3, $4, $5,
          $6, $7, $8, $9, $10,
          $11, $12, $13, $14, $15, $16, $17
        )`,
        [
          row.so_di ?? null,
          trimmedSoKyHieu,
          row.ngay_ban_hanh ?? null,
          typeId,
          row.trich_yeu ?? null,
          departmentId,
          nguoiKyId,
          urgencyId,
          confidentialityId,
          row.link_file ?? null,
          row.noi_nhan ?? null,
          row.kinh_gui ?? null,
          deliveryId,
          row.ngay_gui ?? null,
          row.so_ban ?? null,
          row.ghi_chu ?? null,
          resolveTimestamp(row.created_at)
        ]
      )

      if (normalizedSoKyHieu) {
        existingSoKyHieu.add(normalizedSoKyHieu)
      } else {
        existingNullOutgoingFingerprints.add(
          buildOutgoingFingerprint({
            so_di: row.so_di,
            ngay_ban_hanh: row.ngay_ban_hanh,
            type_id: typeId,
            trich_yeu: row.trich_yeu,
            department_id: departmentId,
            nguoi_ky_id: nguoiKyId,
            urgency_id: urgencyId,
            confidentiality_id: confidentialityId,
            link_file: row.link_file,
            noi_nhan: row.noi_nhan,
            kinh_gui: row.kinh_gui,
            delivery_id: deliveryId,
            ngay_gui: row.ngay_gui,
            so_ban: row.so_ban,
            ghi_chu: row.ghi_chu
          })
        )
      }
      outgoingStats.added += 1
    }

    // Tự khôi phục các danh mục đã xóa mềm trên máy hiện tại nếu văn bản/nhân sự vừa gộp có tham chiếu tới
    await confidentialityLevels.restoreUsedSoftDeleted()
    await deliveryMethods.restoreUsedSoftDeleted()
    await departments.restoreUsedSoftDeleted()
    await partners.restoreUsedSoftDeleted()
    await requirements.restoreUsedSoftDeleted()
    await documentTypes.restoreUsedSoftDeleted()
    await urgencyLevels.restoreUsedSoftDeleted()
    await people.restoreUsedSoftDeleted()

    const categories = {
      departments: departments.stats,
      partners: partners.stats,
      people: people.stats,
      documentTypes: documentTypes.stats,
      urgencyLevels: urgencyLevels.stats,
      confidentialityLevels: confidentialityLevels.stats,
      deliveryMethods: deliveryMethods.stats,
      requirements: requirements.stats
    }

    const allStats: DatabaseMergeEntityStats[] = [
      incomingStats,
      outgoingStats,
      ...Object.values(categories)
    ]

    const totals = allStats.reduce(
      (acc, item) => ({
        added: acc.added + item.added,
        skipped: acc.skipped + item.skipped,
        restored: acc.restored + item.restored
      }),
      { added: 0, skipped: 0, restored: 0 }
    )

    return {
      incomingDocuments: incomingStats,
      outgoingDocuments: outgoingStats,
      categories,
      totals
    }
  })
}

export async function mergeDatabaseFromFile(
  sourceFilePath: string,
  targetDb: PGlite,
  parsers: Record<number, (value: string) => unknown>,
  initSchema: DatabaseInitializer
): Promise<DatabaseMergeSummary> {
  const sourceDb = await openBackupArchive(sourceFilePath, parsers, initSchema)
  try {
    return await mergeDatabaseFromPGlite(sourceDb, targetDb)
  } finally {
    await sourceDb.close()
  }
}
