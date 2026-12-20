import { useEffect, useState, type JSX, type ReactNode } from 'react'
import { Clock } from 'lucide-react'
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
import { cn } from '@/lib/utils'

interface DeleteAlertModalProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: () => void
  title?: string
  description?: ReactNode
  loading?: boolean // Thêm state loading khi đang gọi API xóa (tùy chọn)
  confirmDelaySeconds?: number // Số giây đếm ngược trước khi cho phép bấm xác nhận xóa
}

export function DeleteAlertModal({
  isOpen,
  onClose,
  onConfirm,
  title = 'Bạn có chắc chắn muốn xóa?',
  description = 'Hành động này không thể hoàn tác. Dữ liệu sẽ bị xóa vĩnh viễn khỏi hệ thống.',
  loading = false,
  confirmDelaySeconds = 0
}: DeleteAlertModalProps): JSX.Element {
  const delaySeconds = Math.max(0, Math.floor(confirmDelaySeconds))
  const [remainingSeconds, setRemainingSeconds] = useState(isOpen ? delaySeconds : 0)
  const [prevOpen, setPrevOpen] = useState(isOpen)
  const [prevDelay, setPrevDelay] = useState(delaySeconds)

  if (isOpen !== prevOpen || delaySeconds !== prevDelay) {
    setPrevOpen(isOpen)
    setPrevDelay(delaySeconds)
    setRemainingSeconds(isOpen ? delaySeconds : 0)
  }

  useEffect(() => {
    if (!isOpen || delaySeconds <= 0) return

    const timer = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer)
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => window.clearInterval(timer)
  }, [isOpen, delaySeconds])

  const isCountdownActive = remainingSeconds > 0
  const isConfirmDisabled = loading || isCountdownActive

  return (
    <AlertDialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open && !loading) {
          onClose()
        }
      }}
    >
      <AlertDialogContent className={delaySeconds > 0 ? 'sm:max-w-md' : undefined}>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        {delaySeconds > 0 ? (
          <div
            aria-live="polite"
            className={cn(
              'flex items-center gap-2 rounded-md border px-3 py-2 text-xs',
              isCountdownActive
                ? 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200'
                : 'border-red-200 bg-red-50 text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300'
            )}
          >
            <Clock aria-hidden="true" className="size-4 shrink-0" />
            <span>
              {isCountdownActive
                ? `Vui lòng đợi ${remainingSeconds} giây trước khi xác nhận xóa.`
                : 'Đã hết thời gian chờ. Bạn có thể bấm "Xác nhận xóa" để tiếp tục.'}
            </span>
          </div>
        ) : null}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={loading}>Hủy</AlertDialogCancel>
          <AlertDialogAction
            onClick={(e) => {
              e.preventDefault() // Ngăn đóng modal tự động nếu cần đợi API
              if (isConfirmDisabled) return
              onConfirm()
            }}
            disabled={isConfirmDisabled}
            className="bg-red-600 text-white hover:bg-red-700"
          >
            {loading
              ? 'Đang xóa...'
              : isCountdownActive
                ? `Xác nhận xóa (${remainingSeconds}s)`
                : 'Xác nhận xóa'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
