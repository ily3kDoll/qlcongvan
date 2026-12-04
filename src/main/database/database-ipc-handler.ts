import { ipcMain, dialog, BrowserWindow } from 'electron'
import {
  getCurrentDbDir,
  changeStorageDirectory,
  exportDatabaseToFile,
  importDatabaseFromFile
} from './db'
import { initDatabase } from './db'
import { IPC_CHANNELS } from '../../shared/constants'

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
    } catch (error: any) {
      return { success: false, error: error.message }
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
    } catch (error: any) {
      return { success: false, error: error.message }
    }
  })

  // 3. Nhập file backup dữ liệu
  ipcMain.handle('db:import-data', async (event) => {
    const win = BrowserWindow.fromWebContents(event.sender)
    const { canceled, filePaths } = await dialog.showOpenDialog(win!, {
      title: 'Chọn file sao lưu để khôi phục',
      properties: ['openFile'],
      filters: [{ name: 'PGlite Backup Archive', extensions: ['tar.gz', 'tgz'] }]
    })

    if (canceled || filePaths.length === 0) {
      return { success: false, canceled: true }
    }

    try {
      await importDatabaseFromFile(filePaths[0])
      return { success: true }
    } catch (error: any) {
      // Nếu file lỗi, khởi động lại DB rỗng/hiện tại để app không bị treo
      await initDatabase()
      return { success: false, error: error.message }
    }
  })
}
