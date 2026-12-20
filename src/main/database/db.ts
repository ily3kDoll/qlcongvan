import { PGlite, types } from '@electric-sql/pglite'
import { app } from 'electron'
import { join } from 'path'
import fs from 'fs'
import { type DatabaseImportMode, type DatabaseMergeSummary } from '../../shared/type'
import { getUrgencyColorByDays } from '../../shared/urgency-color'
import { mergeDatabaseFromFile, validateBackupArchive } from './database-merge'

let dbInstance: PGlite | null = null

// DATE trả về chuỗi 'YYYY-MM-DD' thuần để tránh lệch ngày do chuyển đổi UTC <-> local.
// TIMESTAMPTZ trả về ISO-8601 UTC string để đồng bộ với kiểu dữ liệu và hiển thị đúng múi giờ ở UI.
export const PGLITE_PARSERS = {
  [types.DATE]: (value: string) => value,
  [types.TIMESTAMPTZ]: (value: string) => {
    const date = new Date(value)
    return Number.isNaN(date.getTime()) ? value : date.toISOString()
  }
}

const configPath = join(app.getPath('userData'), 'storage-config.json')

export function getCurrentDbDir(): string {
  try {
    if (fs.existsSync(configPath)) {
      const config = JSON.parse(fs.readFileSync(configPath, 'utf-8'))
      if (config.customDbDir && fs.existsSync(config.customDbDir)) {
        return join(config.customDbDir, 'pgdata')
      }
    }
  } catch (err) {
    console.error('Lỗi đọc file config:', err)
  }
  // Mặc định nếu chưa cấu hình hoặc thư mục tùy chỉnh bị xóa/rút USB
  return join(app.getPath('userData'), 'pgdata')
}

export async function initDatabase(loadTarBlob?: Blob): Promise<PGlite> {
  if (dbInstance) return dbInstance

  const dbDir = getCurrentDbDir()

  // Nếu có file backup (Blob), PGlite sẽ tự giải nén và ghi đè vào dbDir
  dbInstance = new PGlite({
    dataDir: dbDir,
    parsers: PGLITE_PARSERS,
    ...(loadTarBlob ? { loadDataDir: loadTarBlob } : {})
  })

  await dbInstance.waitReady
  await setLocalTimeZone(dbInstance)
  await initTable(dbInstance)
  return dbInstance
}

export async function getDb(): Promise<PGlite> {
  if (!dbInstance) {
    return await initDatabase()
  }
  return dbInstance
}

export async function closeDatabase(): Promise<void> {
  if (dbInstance) {
    await dbInstance.close()
    dbInstance = null
  }
}

export async function changeStorageDirectory(
  newDir: string,
  moveExistingData = true
): Promise<void> {
  const oldDbDir = getCurrentDbDir()
  const newDbDir = join(newDir, 'pgdata')

  if (oldDbDir === newDbDir) return

  // Đóng kết nối hiện tại để giải phóng file lock
  await closeDatabase()

  // Di chuyển dữ liệu cũ sang thư mục mới nếu được yêu cầu
  if (moveExistingData && fs.existsSync(oldDbDir)) {
    fs.cpSync(oldDbDir, newDbDir, { recursive: true })
    fs.rmSync(oldDbDir, { recursive: true, force: true })
  }

  // Lưu đường dẫn mới vào storage-config.json
  fs.writeFileSync(configPath, JSON.stringify({ customDbDir: newDir }, null, 2), 'utf-8')

  // Khởi tạo lại DB tại vị trí mới
  await initDatabase()
}

export async function exportDatabaseToFile(targetFilePath: string): Promise<void> {
  const db = await getDb()
  // dumpDataDir('gzip') nén toàn bộ pgdata thành file .tar.gz chuẩn
  const dumpBlob = await db.dumpDataDir('gzip')
  const arrayBuffer = await dumpBlob.arrayBuffer()
  fs.writeFileSync(targetFilePath, Buffer.from(arrayBuffer))
}

export async function importDatabaseFromFile(
  sourceFilePath: string,
  mode: DatabaseImportMode = 'merge'
): Promise<{ mode: DatabaseImportMode; summary?: DatabaseMergeSummary }> {
  if (mode === 'merge') {
    const targetDb = await getDb()
    const summary = await mergeDatabaseFromFile(sourceFilePath, targetDb, PGLITE_PARSERS, initTable)
    return { mode: 'merge', summary }
  }

  // Kiểm tra tính hợp lệ của file sao lưu trước khi đụng vào thư mục dữ liệu hiện tại
  await validateBackupArchive(sourceFilePath, PGLITE_PARSERS, initTable)

  const fileBuffer = fs.readFileSync(sourceFilePath)
  const tarBlob = new Blob([fileBuffer])
  const currentDbDir = getCurrentDbDir()
  const rollbackDir = `${currentDbDir}.__restore_rollback_${Date.now()}`

  // Đóng DB hiện tại
  await closeDatabase()

  // Di chuyển thư mục pgdata cũ sang thư mục tạm để có thể khôi phục nếu giải nén thất bại
  let movedOldDir = false
  if (fs.existsSync(currentDbDir)) {
    fs.renameSync(currentDbDir, rollbackDir)
    movedOldDir = true
  }

  try {
    // Khởi tạo lại PGlite với dữ liệu từ file backup
    await initDatabase(tarBlob)
    if (movedOldDir && fs.existsSync(rollbackDir)) {
      fs.rmSync(rollbackDir, { recursive: true, force: true })
    }
    return { mode: 'overwrite' }
  } catch (error) {
    await closeDatabase()
    if (fs.existsSync(currentDbDir)) {
      fs.rmSync(currentDbDir, { recursive: true, force: true })
    }
    if (movedOldDir && fs.existsSync(rollbackDir)) {
      fs.renameSync(rollbackDir, currentDbDir)
    }
    await initDatabase()
    throw error
  }
}

async function setLocalTimeZone(db: PGlite): Promise<void> {
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone
  if (timeZone) {
    try {
      await db.query(`SELECT set_config('TimeZone', $1, false)`, [timeZone])
      return
    } catch (error) {
      console.warn(`Không thể đặt TimeZone "${timeZone}", dùng offset hệ thống:`, error)
    }
  }

  const offsetMinutes = -new Date().getTimezoneOffset()
  const sign = offsetMinutes >= 0 ? '+' : '-'
  const absMinutes = Math.abs(offsetMinutes)
  const hours = String(Math.floor(absMinutes / 60)).padStart(2, '0')
  const minutes = String(absMinutes % 60).padStart(2, '0')
  await db.exec(`SET TIME ZONE INTERVAL '${sign}${hours}:${minutes}'`)
}

async function migrateLegacyTables(db: PGlite): Promise<void> {
  // Nếu 2 bảng văn bản đang dùng schema text cũ (co_quan_gui / loai_van_ban) thì xóa để tạo lại theo schema khóa ngoại (*_id)
  const legacyDocColumns = await db.query<{ table_name: string }>(`
    SELECT DISTINCT table_name
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND (
        (table_name = 'incoming_documents' AND column_name = 'co_quan_gui')
        OR (table_name = 'outgoing_documents' AND column_name = 'loai_van_ban')
      )
  `)

  for (const { table_name } of legacyDocColumns.rows) {
    if (table_name === 'incoming_documents') {
      await db.exec('DROP TABLE IF EXISTS incoming_documents CASCADE;')
    } else if (table_name === 'outgoing_documents') {
      await db.exec('DROP TABLE IF EXISTS outgoing_documents CASCADE;')
    }
  }

  // Nâng cấp các cột created_at / deleted_at cũ kiểu TIMESTAMP (without time zone) sang TIMESTAMPTZ
  // Dữ liệu cũ được repo ghi bằng new Date().toISOString() nên giá trị lưu trong TIMESTAMP là giờ UTC
  const allowedTables = new Set([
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
  const allowedColumns = new Set(['created_at', 'deleted_at'])

  const legacyTimestamps = await db.query<{ table_name: string; column_name: string }>(`
    SELECT table_name, column_name
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND column_name IN ('created_at', 'deleted_at')
      AND data_type = 'timestamp without time zone'
  `)

  for (const { table_name, column_name } of legacyTimestamps.rows) {
    if (!allowedTables.has(table_name) || !allowedColumns.has(column_name)) continue
    await db.exec(
      `ALTER TABLE "${table_name}" ALTER COLUMN "${column_name}" TYPE TIMESTAMPTZ USING "${column_name}" AT TIME ZONE 'UTC';`
    )
  }
}

export async function initTable(db: PGlite): Promise<void> {
  await migrateLegacyTables(db)

  // Có thể gộp tất cả câu lệnh DDL vào một lần gọi db.exec() để tối ưu tốc độ khởi tạo
  await db.exec(`
    CREATE TABLE IF NOT EXISTS confidentiality_levels (
      id SERIAL PRIMARY KEY,
      do_mat VARCHAR(50) NOT NULL UNIQUE,
      created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
      deleted_at TIMESTAMPTZ DEFAULT NULL
    );

    CREATE TABLE IF NOT EXISTS delivery_methods (
      id SERIAL PRIMARY KEY,
      hinh_thuc VARCHAR(50) NOT NULL UNIQUE,
      created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
      deleted_at TIMESTAMPTZ DEFAULT NULL
    );

    -- Departments
    CREATE TABLE IF NOT EXISTS departments (
      id SERIAL PRIMARY KEY,
      ten_don_vi VARCHAR(150) NOT NULL UNIQUE,
      viet_tat VARCHAR(20),
      email VARCHAR(150),
      created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
      deleted_at TIMESTAMPTZ DEFAULT NULL
    );

    CREATE TABLE IF NOT EXISTS partners (
      id SERIAL PRIMARY KEY,
      ten VARCHAR(200) NOT NULL UNIQUE,
      created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
      deleted_at TIMESTAMPTZ DEFAULT NULL
    );

    CREATE TABLE IF NOT EXISTS requirement (
      id SERIAL PRIMARY KEY,
      ten VARCHAR(200) NOT NULL UNIQUE,
      created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
      deleted_at TIMESTAMPTZ DEFAULT NULL
    );

    CREATE TABLE IF NOT EXISTS people (
      id SERIAL PRIMARY KEY,
      ho_ten VARCHAR(100) NOT NULL,
      chuc_vu VARCHAR(150),
      email VARCHAR(150) UNIQUE,
      department_id INTEGER REFERENCES departments(id),
      is_signer BOOLEAN NOT NULL DEFAULT FALSE,
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
      deleted_at TIMESTAMPTZ DEFAULT NULL
    );

    CREATE TABLE IF NOT EXISTS document_types (
      id SERIAL PRIMARY KEY,
      ten_loai TEXT NOT NULL UNIQUE,               -- Công văn, Quyết định...
      viet_tat TEXT,                               -- QĐ, TB, TTr... (công văn: NULL)
      so_di_cuoi_truoc INTEGER NOT NULL DEFAULT 0, -- Dùng khi đánh số theo loại
      mau_van_ban_url TEXT,                        -- Link mẫu Google Docs
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
      deleted_at TIMESTAMPTZ DEFAULT NULL
    );

    CREATE TABLE IF NOT EXISTS urgency_levels (
      id SERIAL PRIMARY KEY,
      do_khan VARCHAR(50) NOT NULL UNIQUE,
      so_ngay_xu_ly SMALLINT NOT NULL CHECK (so_ngay_xu_ly >= 0),
      mau_sac VARCHAR(20),
      created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
      deleted_at TIMESTAMPTZ DEFAULT NULL
    );

    CREATE TABLE IF NOT EXISTS incoming_documents (
      id SERIAL PRIMARY KEY,
      so_den INTEGER UNIQUE,
      ngay_den DATE,

      partner_id INTEGER REFERENCES partners(id),
      so_ky_hieu_goc VARCHAR(100),
      ngay_van_ban DATE,
      type_id INTEGER REFERENCES document_types(id),
      trich_yeu TEXT,
      urgency_id INTEGER REFERENCES urgency_levels(id),
      confidentiality_id INTEGER REFERENCES confidentiality_levels(id),
      delivery_id INTEGER REFERENCES delivery_methods(id),

      requirement_id INTEGER REFERENCES requirement(id),
      y_kien TEXT,
      department_id INTEGER REFERENCES departments(id),
      people_id INTEGER REFERENCES people(id),
      han_xu_ly DATE,
      ngay_hoan_thanh DATE,
      ghi_chu TEXT,
      created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS outgoing_documents (
      id SERIAL PRIMARY KEY,
      so_di INTEGER,
      so_ky_hieu VARCHAR(100) UNIQUE,
      ngay_ban_hanh DATE,

      type_id INTEGER REFERENCES document_types(id),
      trich_yeu TEXT,
      department_id INTEGER REFERENCES departments(id),
      nguoi_ky_id INTEGER REFERENCES people(id),
      urgency_id INTEGER REFERENCES urgency_levels(id),
      confidentiality_id INTEGER REFERENCES confidentiality_levels(id),
      link_file TEXT,

      noi_nhan TEXT,
      kinh_gui TEXT,
      delivery_id INTEGER REFERENCES delivery_methods(id),
      ngay_gui DATE,
      so_ban INTEGER,
      ghi_chu TEXT,
      created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
    );

    -- Indexes
    CREATE INDEX IF NOT EXISTS idx_incoming_documents_ngay_den
      ON incoming_documents (ngay_den DESC NULLS LAST, id DESC);
    CREATE INDEX IF NOT EXISTS idx_incoming_documents_ngay_van_ban
      ON incoming_documents (ngay_van_ban);
    CREATE INDEX IF NOT EXISTS idx_incoming_documents_han_xu_ly
      ON incoming_documents (han_xu_ly);
    CREATE INDEX IF NOT EXISTS idx_incoming_documents_ngay_hoan_thanh
      ON incoming_documents (ngay_hoan_thanh);
    CREATE INDEX IF NOT EXISTS idx_incoming_documents_partner
      ON incoming_documents (partner_id);
    CREATE INDEX IF NOT EXISTS idx_incoming_documents_type
      ON incoming_documents (type_id);
    CREATE INDEX IF NOT EXISTS idx_incoming_documents_department
      ON incoming_documents (department_id);
    CREATE INDEX IF NOT EXISTS idx_incoming_documents_people
      ON incoming_documents (people_id);
    CREATE INDEX IF NOT EXISTS idx_outgoing_documents_ngay_ban_hanh
      ON outgoing_documents (ngay_ban_hanh DESC NULLS LAST, id DESC);
    CREATE INDEX IF NOT EXISTS idx_outgoing_documents_ngay_gui
      ON outgoing_documents (ngay_gui);
    CREATE INDEX IF NOT EXISTS idx_outgoing_documents_type
      ON outgoing_documents (type_id);
    CREATE INDEX IF NOT EXISTS idx_outgoing_documents_department
      ON outgoing_documents (department_id);
    CREATE INDEX IF NOT EXISTS idx_outgoing_documents_nguoi_ky
      ON outgoing_documents (nguoi_ky_id);
  `)

  await migrateUrgencyColors(db)
}

async function migrateUrgencyColors(db: PGlite): Promise<void> {
  await db.exec(`
    ALTER TABLE urgency_levels
    ADD COLUMN IF NOT EXISTS mau_sac VARCHAR(20);
  `)

  const missingColors = await db.query<{ id: number; so_ngay_xu_ly: number }>(
    `SELECT id, so_ngay_xu_ly
     FROM urgency_levels
     WHERE mau_sac IS NULL OR TRIM(mau_sac) = ''`
  )

  for (const row of missingColors.rows) {
    const color = getUrgencyColorByDays(row.so_ngay_xu_ly)
    await db.query('UPDATE urgency_levels SET mau_sac = $1 WHERE id = $2', [color, row.id])
  }
}
