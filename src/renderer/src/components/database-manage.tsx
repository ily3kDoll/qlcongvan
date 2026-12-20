import React, { useState } from 'react'
import {
  Database,
  FolderOpen,
  Download,
  Upload,
  Copy,
  Check,
  Loader2,
  AlertTriangle,
  GitMerge,
  RotateCcw,
  CheckCircle2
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
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import {
  type DatabaseImportMode,
  type DatabaseMergeEntityStats,
  type DatabaseMergeSummary
} from '../../../shared/type'
import { toast } from 'sonner'

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback
}

interface SummaryRowItem {
  label: string
  stats: DatabaseMergeEntityStats
}

function getSummaryRows(summary: DatabaseMergeSummary): SummaryRowItem[] {
  return [
    { label: 'Văn bản đến', stats: summary.incomingDocuments },
    { label: 'Văn bản đi', stats: summary.outgoingDocuments },
    { label: 'Đơn vị', stats: summary.categories.departments },
    { label: 'Cơ quan / Đối tác', stats: summary.categories.partners },
    { label: 'Nhân sự', stats: summary.categories.people },
    { label: 'Loại văn bản', stats: summary.categories.documentTypes },
    { label: 'Độ khẩn', stats: summary.categories.urgencyLevels },
    { label: 'Độ mật', stats: summary.categories.confidentialityLevels },
    { label: 'Hình thức gửi', stats: summary.categories.deliveryMethods },
    { label: 'Yêu cầu xử lý', stats: summary.categories.requirements }
  ]
}

export function DatabaseManagerDropdown(): React.JSX.Element {
  const [storagePath, setStoragePath] = useState<string>('')
  const [isStorageDialogOpen, setIsStorageDialogOpen] = useState(false)
  const [isImportDialogOpen, setIsImportDialogOpen] = useState(false)
  const [importMode, setImportMode] = useState<DatabaseImportMode>('merge')
  const [mergeSummary, setMergeSummary] = useState<DatabaseMergeSummary | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [copied, setCopied] = useState(false)

  // Mở Dialog và lấy đường dẫn lưu trữ hiện tại
  const handleOpenStorageDialog = (): void => {
    setIsStorageDialogOpen(true)
    void window.api.database
      .getStoragePath()
      .then((currentPath) => setStoragePath(currentPath))
      .catch((error) => {
        console.error('Không thể lấy đường dẫn lưu trữ:', error)
      })
  }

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
      if (res.success && res.path) {
        setStoragePath(res.path)
        toast.success('Đã di chuyển thư mục lưu trữ dữ liệu thành công!')
        setIsStorageDialogOpen(false)
        // Reload để đồng bộ lại dữ liệu từ thư mục mới
        window.location.reload()
      } else if (!res.canceled) {
        toast.error(res.error || 'Không thể đổi thư mục lưu trữ.')
      }
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, 'Đã xảy ra lỗi khi đổi thư mục.'))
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
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, 'Đã xảy ra lỗi khi xuất dữ liệu.'))
    } finally {
      setIsLoading(false)
    }
  }

  const handleOpenImportDialog = (): void => {
    setImportMode('merge')
    setIsImportDialogOpen(true)
  }

  // 3. Nhập file backup (.tar.gz) theo chế độ đã chọn
  const handleImportData = async (): Promise<void> => {
    setIsLoading(true)
    try {
      const res = await window.api.database.importData(importMode)
      if (res.success) {
        setIsImportDialogOpen(false)
        if (res.mode === 'merge' && res.summary) {
          setMergeSummary(res.summary)
        } else {
          toast.success('Khôi phục dữ liệu thành công! Đang tải lại ứng dụng...')
          setTimeout(() => {
            window.location.reload()
          }, 600)
        }
      } else if (!res.canceled) {
        toast.error(res.error || 'File sao lưu không hợp lệ hoặc bị hỏng.')
      }
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, 'Đã xảy ra lỗi khi nhập dữ liệu.'))
    } finally {
      setIsLoading(false)
    }
  }

  const handleCloseSummaryAndReload = (): void => {
    setMergeSummary(null)
    window.location.reload()
  }

  const summaryRows = mergeSummary ? getSummaryRows(mergeSummary) : []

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

          <DropdownMenuItem onClick={handleOpenStorageDialog} className="cursor-pointer gap-2">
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
            onClick={handleOpenImportDialog}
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

      {/* DIALOG 2: CHỌN CHẾ ĐỘ NHẬP / KHÔI PHỤC FILE BACKUP */}
      <Dialog
        open={isImportDialogOpen}
        onOpenChange={(open) => {
          if (!isLoading) setIsImportDialogOpen(open)
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Upload className="h-5 w-5 text-primary" />
              Nhập / Khôi phục dữ liệu
            </DialogTitle>
            <DialogDescription>
              Chọn chế độ xử lý khi nhập dữ liệu từ file sao lưu (<code>.tar.gz</code>).
            </DialogDescription>
          </DialogHeader>

          <div role="radiogroup" aria-label="Chế độ nhập dữ liệu" className="space-y-3 py-1">
            <button
              type="button"
              role="radio"
              aria-checked={importMode === 'merge'}
              disabled={isLoading}
              onClick={() => setImportMode('merge')}
              className={cn(
                'w-full rounded-lg border p-3.5 text-left transition-colors',
                importMode === 'merge'
                  ? 'border-primary bg-primary/5 ring-1 ring-primary'
                  : 'border-border hover:bg-muted/50'
              )}
            >
              <div className="flex items-start gap-3">
                <GitMerge
                  className={cn(
                    'mt-0.5 h-5 w-5 shrink-0',
                    importMode === 'merge' ? 'text-primary' : 'text-muted-foreground'
                  )}
                />
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-sm">Gộp dữ liệu</span>
                    <Badge variant="secondary" className="text-[11px] font-normal">
                      Mặc định
                    </Badge>
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Giữ nguyên toàn bộ dữ liệu cũ trên máy, chỉ thêm văn bản và danh mục mới từ file
                    sao lưu. Bản ghi trùng Số đến / Số ký hiệu hoặc danh mục đã có sẽ được bỏ qua;
                    danh mục cũ đã xóa mềm sẽ tự khôi phục nếu văn bản mới có sử dụng.
                  </p>
                </div>
              </div>
            </button>

            <button
              type="button"
              role="radio"
              aria-checked={importMode === 'overwrite'}
              disabled={isLoading}
              onClick={() => setImportMode('overwrite')}
              className={cn(
                'w-full rounded-lg border p-3.5 text-left transition-colors',
                importMode === 'overwrite'
                  ? 'border-amber-600 bg-amber-50/70 ring-1 ring-amber-600 dark:bg-amber-950/30'
                  : 'border-border hover:bg-muted/50'
              )}
            >
              <div className="flex items-start gap-3">
                <RotateCcw
                  className={cn(
                    'mt-0.5 h-5 w-5 shrink-0',
                    importMode === 'overwrite' ? 'text-amber-600' : 'text-muted-foreground'
                  )}
                />
                <div className="space-y-1">
                  <span className="font-medium text-sm">Ghi đè toàn bộ</span>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Xóa toàn bộ dữ liệu hiện tại và khôi phục nguyên bản theo file sao lưu.
                  </p>
                </div>
              </div>
            </button>

            {importMode === 'overwrite' && (
              <div className="flex items-start gap-2.5 rounded-md border border-amber-300 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <span>
                  Toàn bộ dữ liệu văn bản hiện tại sẽ bị <strong>ghi đè hoàn toàn</strong>. Bạn nên
                  xuất một bản sao lưu hiện tại trước khi thực hiện thao tác này.
                </span>
              </div>
            )}
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsImportDialogOpen(false)}
              disabled={isLoading}
            >
              Hủy
            </Button>
            <Button
              type="button"
              onClick={handleImportData}
              disabled={isLoading}
              className={cn(
                'gap-2',
                importMode === 'overwrite' && 'bg-amber-600 text-white hover:bg-amber-700'
              )}
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : importMode === 'merge' ? (
                <GitMerge className="h-4 w-4" />
              ) : (
                <RotateCcw className="h-4 w-4" />
              )}
              {importMode === 'merge' ? 'Chọn file và gộp dữ liệu' : 'Chọn file và ghi đè'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* DIALOG 3: TÓM TẮT KẾT QUẢ GỘP DỮ LIỆU */}
      <Dialog
        open={mergeSummary !== null}
        onOpenChange={(open) => {
          if (!open) handleCloseSummaryAndReload()
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="h-5 w-5" />
              Gộp dữ liệu thành công
            </DialogTitle>
            <DialogDescription>
              Dữ liệu hiện tại đã được giữ nguyên và bổ sung thêm bản ghi mới từ file sao lưu.
            </DialogDescription>
          </DialogHeader>

          {mergeSummary && (
            <div className="space-y-4 py-1">
              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-lg border bg-emerald-50/70 p-2.5 text-center dark:bg-emerald-950/30">
                  <div className="text-lg font-semibold text-emerald-700 dark:text-emerald-400">
                    {mergeSummary.totals.added}
                  </div>
                  <div className="text-xs text-muted-foreground">Đã thêm mới</div>
                </div>
                <div className="rounded-lg border bg-muted/40 p-2.5 text-center">
                  <div className="text-lg font-semibold">{mergeSummary.totals.skipped}</div>
                  <div className="text-xs text-muted-foreground">Bỏ qua (trùng)</div>
                </div>
                <div className="rounded-lg border bg-blue-50/70 p-2.5 text-center dark:bg-blue-950/30">
                  <div className="text-lg font-semibold text-blue-700 dark:text-blue-400">
                    {mergeSummary.totals.restored}
                  </div>
                  <div className="text-xs text-muted-foreground">Khôi phục danh mục</div>
                </div>
              </div>

              <div className="max-h-64 overflow-y-auto rounded-lg border">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-muted/80 text-xs text-muted-foreground backdrop-blur">
                    <tr>
                      <th className="px-3 py-2 text-left font-medium">Nhóm dữ liệu</th>
                      <th className="px-2.5 py-2 text-right font-medium">Thêm mới</th>
                      <th className="px-2.5 py-2 text-right font-medium">Bỏ qua</th>
                      <th className="px-3 py-2 text-right font-medium">Khôi phục</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {summaryRows.map((row) => {
                      const hasChanges = row.stats.added > 0 || row.stats.restored > 0
                      const isEmpty =
                        row.stats.added === 0 && row.stats.skipped === 0 && row.stats.restored === 0
                      return (
                        <tr
                          key={row.label}
                          className={cn(
                            isEmpty && 'text-muted-foreground/70',
                            hasChanges && 'bg-emerald-50/30 dark:bg-emerald-950/15'
                          )}
                        >
                          <td className="px-3 py-1.5 font-medium">{row.label}</td>
                          <td className="px-2.5 py-1.5 text-right tabular-nums">
                            {row.stats.added > 0 ? (
                              <span className="font-medium text-emerald-700 dark:text-emerald-400">
                                +{row.stats.added}
                              </span>
                            ) : (
                              0
                            )}
                          </td>
                          <td className="px-2.5 py-1.5 text-right tabular-nums">
                            {row.stats.skipped}
                          </td>
                          <td className="px-3 py-1.5 text-right tabular-nums">
                            {row.stats.restored > 0 ? (
                              <span className="font-medium text-blue-700 dark:text-blue-400">
                                {row.stats.restored}
                              </span>
                            ) : (
                              0
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button type="button" onClick={handleCloseSummaryAndReload}>
              Đóng và tải lại ứng dụng
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
