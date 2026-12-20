import { ipcMain, dialog, BrowserWindow } from 'electron'
import {
  getCurrentDbDir,
  changeStorageDirectory,
  exportDatabaseToFile,
  importDatabaseFromFile,
  initDatabase
} from './db'
import { IPC_CHANNELS } from '../../shared/constants'
import { type DatabaseImportMode } from '../../shared/type'

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback
}

export function registerDatabaseIpcHandlers(): void {
  // Lấy đường dẫn đang lưu hiện tại
  ipcMain.handle('db:get-storage-path', () => {
    return getCurrentDbDir()
  })

  // 1. Chọn thư mục lưu trữ mới
  ipcMain.handle(IPC_CHANNELS.DATABASE.SELECT_STORAGE, async (event) => {
    console.log('wtrfff')
    const win = BrowserWindow.fromWebContents(event.sender)
    const { canceled, filePaths } = await dialog.showOpenDialog(win!, {
      title: 'Chọn thư mục lưu trữ dữ liệu',
      properties: ['openDirectory', 'createDirectory']
    })

    if (canceled || filePaths.length === 0) {
      return { success: false, canceled: true }
    }

    try {
      await changeStorageDirectory(filePaths[0], true)
      return { success: true, path: getCurrentDbDir() }
    } catch (error: unknown) {
      return { success: false, error: getErrorMessage(error, 'Không thể đổi thư mục lưu trữ.') }
    }
  })

  // 2. Xuất file backup dữ liệu
  ipcMain.handle('db:export-data', async (event) => {
    const win = BrowserWindow.fromWebContents(event.sender)
    const now = new Date()
    const localDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
    const defaultName = `backup-vanban-${localDate}.tar.gz`

    const { canceled, filePath } = await dialog.showSaveDialog(win!, {
      title: 'Xuất file sao lưu dữ liệu',
      defaultPath: defaultName,
      filters: [{ name: 'PGlite Backup Archive', extensions: ['tar.gz', 'tgz'] }]
    })

    if (canceled || !filePath) {
      return { success: false, canceled: true }
    }

    try {
      await exportDatabaseToFile(filePath)
      return { success: true, filePath }
    } catch (error: unknown) {
      return { success: false, error: getErrorMessage(error, 'Xuất file sao lưu thất bại.') }
    }
  })

  // 3. Nhập file backup dữ liệu (mặc định gộp dữ liệu, tùy chọn ghi đè toàn bộ)
  ipcMain.handle(
    IPC_CHANNELS.DATABASE.IMPORT_DATA,
    async (event, mode: DatabaseImportMode = 'merge') => {
      const importMode: DatabaseImportMode = mode === 'overwrite' ? 'overwrite' : 'merge'
      const win = BrowserWindow.fromWebContents(event.sender)
      const { canceled, filePaths } = await dialog.showOpenDialog(win!, {
        title:
          importMode === 'overwrite'
            ? 'Chọn file sao lưu để ghi đè dữ liệu'
            : 'Chọn file sao lưu để gộp dữ liệu',
        properties: ['openFile'],
        filters: [{ name: 'PGlite Backup Archive', extensions: ['tar.gz', 'tgz'] }]
      })

      if (canceled || filePaths.length === 0) {
        return { success: false, canceled: true }
      }

      try {
        const result = await importDatabaseFromFile(filePaths[0], importMode)
        return { success: true, mode: result.mode, summary: result.summary }
      } catch (error: unknown) {
        // Đảm bảo DB hiện tại vẫn sẵn sàng nếu thao tác nhập gặp lỗi
        await initDatabase()
        return {
          success: false,
          error: getErrorMessage(error, 'File sao lưu không hợp lệ hoặc bị hỏng.')
        }
      }
    }
  )
}
