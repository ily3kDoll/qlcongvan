import React, { useState, useEffect } from 'react'
import {
  Database,
  FolderOpen,
  Download,
  Upload,
  Copy,
  Check,
  Loader2,
  AlertTriangle
} from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner' // Hoặc dùng useToast() nếu bạn dùng Shadcn Toast

export function DatabaseManagerDropdown(): React.JSX.Element {
  const [storagePath, setStoragePath] = useState<string>('')
  const [isStorageDialogOpen, setIsStorageDialogOpen] = useState(false)
  const [isImportConfirmOpen, setIsImportConfirmOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [copied, setCopied] = useState(false)

  // Lấy đường dẫn lưu trữ hiện tại khi mở Dialog
  const fetchStoragePath = async (): Promise<void> => {
    try {
      const currentPath = await window.api.database.getStoragePath()
      setStoragePath(currentPath)
    } catch (error) {
      console.error('Không thể lấy đường dẫn lưu trữ:', error)
    }
  }

  useEffect(() => {
    if (isStorageDialogOpen) {
      fetchStoragePath()
    }
  }, [isStorageDialogOpen])

  // Sao chép đường dẫn vào clipboard
  const handleCopyPath = async (): Promise<void> => {
    if (!storagePath) return
    await navigator.clipboard.writeText(storagePath)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  // 1. Chọn thư mục lưu trữ mới
  const handleChangeStorageDir = async (): Promise<void> => {
    setIsLoading(true)
    try {
      const res = await window.api.database.selectStorageDir()
      console.log(res)
      if (res.success && res.path) {
        setStoragePath(res.path)
        toast.success('Đã di chuyển thư mục lưu trữ dữ liệu thành công!')
        setIsStorageDialogOpen(false)
        // Reload để đồng bộ lại dữ liệu từ thư mục mới
        window.location.reload()
      } else if (!res.canceled) {
        toast.error(res.error || 'Không thể đổi thư mục lưu trữ.')
      }
    } catch (error: any) {
      console.log(error)
      toast.error(error?.message || 'Đã xảy ra lỗi khi đổi thư mục.')
    } finally {
      setIsLoading(false)
    }
  }

  // 2. Xuất file backup (.tar.gz)
  const handleExportData = async (): Promise<void> => {
    setIsLoading(true)
    try {
      const res = await window.api.database.exportData()
      if (res.success) {
        toast.success(`Đã xuất file sao lưu tại: ${res.filePath}`)
      } else if (!res.canceled) {
        toast.error(res.error || 'Xuất file sao lưu thất bại.')
      }
    } catch (error: any) {
      toast.error(error?.message || 'Đã xảy ra lỗi khi xuất dữ liệu.')
    } finally {
      setIsLoading(false)
    }
  }

  // 3. Nhập file backup (.tar.gz)
  const handleImportData = async (): Promise<void> => {
    setIsLoading(true)
    try {
      const res = await window.api.database.importData()
      if (res.success) {
        toast.success('Khôi phục dữ liệu thành công! Đang tải lại ứng dụng...')
        setIsImportConfirmOpen(false)
        setTimeout(() => {
          window.location.reload()
        }, 600)
      } else if (!res.canceled) {
        toast.error(res.error || 'File sao lưu không hợp lệ hoặc bị hỏng.')
      }
    } catch (error: any) {
      toast.error(error?.message || 'Đã xảy ra lỗi khi nhập dữ liệu.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <>
      {/* DROPDOWN MENU */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" className="gap-2" disabled={isLoading}>
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Database className="h-4 w-4" />
            )}
            <span>Dữ liệu</span>
          </Button>
        </DropdownMenuTrigger>

        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel>Quản lý cơ sở dữ liệu</DropdownMenuLabel>
          <DropdownMenuSeparator />

          <DropdownMenuItem
            onClick={() => setIsStorageDialogOpen(true)}
            className="cursor-pointer gap-2"
          >
            <FolderOpen className="h-4 w-4 text-muted-foreground" />
            <span>Vị trí lưu trữ dữ liệu</span>
          </DropdownMenuItem>

          <DropdownMenuSeparator />

          <DropdownMenuItem
            onClick={handleExportData}
            disabled={isLoading}
            className="cursor-pointer gap-2"
          >
            <Download className="h-4 w-4 text-muted-foreground" />
            <span>Xuất file sao lưu (.tar.gz)</span>
          </DropdownMenuItem>

          <DropdownMenuItem
            onClick={() => setIsImportConfirmOpen(true)}
            disabled={isLoading}
            className="cursor-pointer gap-2 text-amber-600 focus:text-amber-600"
          >
            <Upload className="h-4 w-4" />
            <span>Nhập / Khôi phục dữ liệu</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* DIALOG 1: XEM & ĐỔI THƯ MỤC LƯU TRỮ */}
      <Dialog open={isStorageDialogOpen} onOpenChange={setIsStorageDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FolderOpen className="h-5 w-5 text-primary" />
              Vị trí lưu trữ dữ liệu
            </DialogTitle>
            <DialogDescription>
              Toàn bộ dữ liệu văn bản được lưu cục bộ tại thư mục bên dưới. Khi đổi sang thư mục mới
              (ví dụ ổ D hoặc USB), dữ liệu hiện tại sẽ tự động được di chuyển sang.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2 py-2">
            <Label htmlFor="db-storage-path">Đường dẫn hiện tại</Label>
            <div className="flex items-center gap-2">
              <Input
                id="db-storage-path"
                value={storagePath}
                readOnly
                className="bg-muted font-mono text-xs"
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={handleCopyPath}
                title="Sao chép đường dẫn"
              >
                {copied ? (
                  <Check className="h-4 w-4 text-green-600" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:justify-between">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setIsStorageDialogOpen(false)}
              disabled={isLoading}
            >
              Đóng
            </Button>
            <Button
              type="button"
              onClick={handleChangeStorageDir}
              disabled={isLoading}
              className="gap-2"
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <FolderOpen className="h-4 w-4" />
              )}
              Chọn thư mục khác
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ALERT DIALOG 2: XÁC NHẬN TRƯỚC KHI NHẬP FILE BACKUP */}
      <AlertDialog open={isImportConfirmOpen} onOpenChange={setIsImportConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-amber-600">
              <AlertTriangle className="h-5 w-5" />
              Xác nhận khôi phục dữ liệu
            </AlertDialogTitle>
            <AlertDialogDescription>
              Toàn bộ dữ liệu văn bản hiện tại sẽ bị <strong>ghi đè hoàn toàn</strong> bởi dữ liệu
              từ file sao lưu (<code>.tar.gz</code>). Bạn nên xuất một bản sao lưu hiện tại trước
              khi thực hiện thao tác này.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isLoading}>Hủy</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault()
                handleImportData()
              }}
              disabled={isLoading}
              className="gap-2 bg-amber-600 hover:bg-amber-700"
            >
              {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
              Chọn file và khôi phục
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
