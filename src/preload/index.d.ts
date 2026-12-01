import { ElectronAPI } from '@electron-toolkit/preload'

type CustomAPI = typeof import('./index').api // Hoặc khai báo interface trực tiếp
declare global {
  interface Window {
    electron: ElectronAPI
    api: CustomAPI
  }
}
