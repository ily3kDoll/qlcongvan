import { PGlite } from '@electric-sql/pglite'
import { app } from 'electron'
import { join } from 'path'
import fs from 'fs'

let dbInstance: PGlite | null = null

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
  dbInstance = loadTarBlob
    ? new PGlite({ dataDir: dbDir, loadDataDir: loadTarBlob })
    : new PGlite(dbDir)

  await dbInstance.waitReady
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

export async function importDatabaseFromFile(sourceFilePath: string): Promise<void> {
  const fileBuffer = fs.readFileSync(sourceFilePath)
  const tarBlob = new Blob([fileBuffer])
  const currentDbDir = getCurrentDbDir()

  // Đóng DB hiện tại
  await closeDatabase()

  // Xóa thư mục pgdata cũ để tránh xung đột file khi giải nén bản backup mới
  if (fs.existsSync(currentDbDir)) {
    fs.rmSync(currentDbDir, { recursive: true, force: true })
  }

  // Khởi tạo lại PGlite với dữ liệu từ file backup
  await initDatabase(tarBlob)
}

async function initTable(db: PGlite): Promise<void> {
  // Có thể gộp tất cả câu lệnh DDL vào một lần gọi db.exec() để tối ưu tốc độ khởi tạo
  await db.exec(`
    CREATE TABLE IF NOT EXISTS confidentiality_levels (
      id SERIAL PRIMARY KEY,
      do_mat VARCHAR(50) NOT NULL UNIQUE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      deleted_at TIMESTAMP DEFAULT NULL
    );

    CREATE TABLE IF NOT EXISTS delivery_methods (
      id SERIAL PRIMARY KEY,
      hinh_thuc VARCHAR(50) NOT NULL UNIQUE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      deleted_at TIMESTAMP DEFAULT NULL
    );

    -- Departments
    CREATE TABLE IF NOT EXISTS departments (
      id SERIAL PRIMARY KEY,
      ten_don_vi VARCHAR(150) NOT NULL UNIQUE,
      viet_tat VARCHAR(20),
      email VARCHAR(150),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      deleted_at TIMESTAMP DEFAULT NULL
    );

    CREATE TABLE IF NOT EXISTS partners (
      id SERIAL PRIMARY KEY,
      ten VARCHAR(200) NOT NULL UNIQUE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      deleted_at TIMESTAMP DEFAULT NULL
    );

    CREATE TABLE IF NOT EXISTS requirement (
      id SERIAL PRIMARY KEY,
      ten VARCHAR(200) NOT NULL UNIQUE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      deleted_at TIMESTAMP DEFAULT NULL
    );

    CREATE TABLE IF NOT EXISTS people (
      id SERIAL PRIMARY KEY,
      ho_ten VARCHAR(100) NOT NULL,
      chuc_vu VARCHAR(150),
      email VARCHAR(150) UNIQUE,
      department_id INTEGER REFERENCES departments(id),
      is_signer BOOLEAN NOT NULL DEFAULT FALSE,
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      deleted_at TIMESTAMP DEFAULT NULL
    );

    CREATE TABLE IF NOT EXISTS document_types (
      id SERIAL PRIMARY KEY,
      ten_loai TEXT NOT NULL UNIQUE,               -- Công văn, Quyết định...
      viet_tat TEXT,                               -- QĐ, TB, TTr... (công văn: NULL)
      so_di_cuoi_truoc INTEGER NOT NULL DEFAULT 0, -- Dùng khi đánh số theo loại
      mau_van_ban_url TEXT,                        -- Link mẫu Google Docs
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      deleted_at TIMESTAMP DEFAULT NULL
    );

    CREATE TABLE IF NOT EXISTS urgency_levels (
      id SERIAL PRIMARY KEY,
      do_khan VARCHAR(50) NOT NULL UNIQUE,
      so_ngay_xu_ly SMALLINT NOT NULL CHECK (so_ngay_xu_ly >= 0),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      deleted_at TIMESTAMP DEFAULT NULL
    );

    CREATE TABLE IF NOT EXISTS incoming_documents (
      id SERIAL PRIMARY KEY,
      so_den INTEGER NOT NULL UNIQUE,
      ngay_den DATE NOT NULL DEFAULT CURRENT_DATE,

      partner_id INTEGER REFERENCES partners(id),
      so_ky_hieu_goc VARCHAR(100),
      ngay_van_ban DATE,
      type_id INTEGER REFERENCES document_types(id),
      trich_yeu TEXT NOT NULL,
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
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS outgoing_documents (
      id SERIAL PRIMARY KEY,
      so_di INTEGER NOT NULL,
      so_ky_hieu VARCHAR(100) NOT NULL UNIQUE,
      ngay_ban_hanh DATE NOT NULL DEFAULT CURRENT_DATE,
      
      type_id INTEGER NOT NULL REFERENCES document_types(id),
      trich_yeu TEXT NOT NULL,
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
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    -- Indexes
    CREATE INDEX IF NOT EXISTS idx_incoming_documents_ngay_den
      ON incoming_documents (ngay_den DESC, id DESC);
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
      ON outgoing_documents (ngay_ban_hanh DESC, id DESC);
    CREATE INDEX IF NOT EXISTS idx_outgoing_documents_ngay_gui
      ON outgoing_documents (ngay_gui);
    CREATE INDEX IF NOT EXISTS idx_outgoing_documents_type
      ON outgoing_documents (type_id);
    CREATE INDEX IF NOT EXISTS idx_outgoing_documents_department
      ON outgoing_documents (department_id);
    CREATE INDEX IF NOT EXISTS idx_outgoing_documents_nguoi_ky
      ON outgoing_documents (nguoi_ky_id);
  `)

  // await db.exec(`
  //   CREATE TABLE IF NOT EXISTS document_assignments (
  //     id SERIAL PRIMARY KEY,
  //     incoming_id INTEGER NOT NULL REFERENCES incoming_documents(id) ON DELETE CASCADE,
  //     person_id INTEGER NOT NULL REFERENCES people(id),
  //     vai_tro VARCHAR(20) NOT NULL DEFAULT 'xu_ly'
  //       CHECK (vai_tro IN ('chu_tri', 'xu_ly', 'phoi_hop')),
  //     y_kien TEXT,
  //     assigned_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  //     completed_at TIMESTAMP
  //   );
  // `)
}
