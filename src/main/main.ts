import { app, shell, BrowserWindow, ipcMain, dialog } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../renderer/src/assets/bca.png?asset'
import { closeDatabase, initDatabase } from './database/db'
import { DepartmentRepository } from './database/department.repo'
import { DocumentTypeRepository } from './database/document-type.repo'
import { UrgencyLevelsRepository } from './database/urgency-levels.repo'
import { ConfidentialityLevelsRepo } from './database/confidentiality_levels.repo'
import { DeliveryMethodsRepo } from './database/delivery-methods.repo'
import { PeopleRepo } from './database/people.repo'
import { PartnersRepo } from './database/partners.repo'
import { IncomingDocumentsRepo } from './database/incoming-documents.repo'
import { OutgoingDocumentsRepo } from './database/outgoing-documents.repo'
import { RequirementRepo } from './database/requirement.repo'
import { StatisticsRepo } from './database/statistics.repo'
import { registerDatabaseIpcHandlers } from './database/database-ipc-handler'

function createWindow(): void {
  // Create the browser window.
  const mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 600,
    show: false,
    autoHideMenuBar: true,
    icon,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      nodeIntegration: false,
      contextIsolation: true
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.maximize()
    mainWindow.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  // HMR for renderer base on electron-vite cli.
  // Load the remote URL for development or the local html file for production.
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(async () => {
  electronApp.setAppUserModelId('com.electron')

  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  // Initialize the database
  try {
    await initDatabase()
  } catch (error: any) {
    console.error('Failed to initialize the database:', error)
    dialog.showErrorBox(
      'Lỗi khởi tạo cơ sở dữ liệu',
      `Không thể khởi động PGlite: ${error?.message || error}`
    )
    app.quit()
    return
  }

  // IPC Handler
  registerDatabaseIpcHandlers()
  DepartmentRepository()
  DocumentTypeRepository()
  UrgencyLevelsRepository()
  ConfidentialityLevelsRepo()
  DeliveryMethodsRepo()
  PeopleRepo()
  PartnersRepo()
  IncomingDocumentsRepo()
  OutgoingDocumentsRepo()
  RequirementRepo()
  StatisticsRepo()

  // IPC test
  ipcMain.on('ping', () => console.log('pong'))

  createWindow()

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

let isQuitting = false
app.on('before-quit', async (event) => {
  if (!isQuitting) {
    event.preventDefault()
    isQuitting = true
    try {
      await closeDatabase()
    } catch (err) {
      console.error('Lỗi khi đóng database:', err)
    } finally {
      app.exit(0)
    }
  }
})

// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and require them here.
