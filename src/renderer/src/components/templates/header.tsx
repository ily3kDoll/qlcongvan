import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  Building,
  Building2,
  CheckSquare,
  Files,
  FileText,
  Home,
  Lock,
  Search,
  Send,
  Share2,
  Users
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut
} from '@/components/ui/command'
import { Button } from '../ui/button'

type PageItem = {
  label: string
  path: string
  icon: LucideIcon
}

const pageGroups: { label: string; items: PageItem[] }[] = [
  {
    label: 'Điều hướng',
    items: [{ label: 'Trang chủ', path: '/', icon: Home }]
  },
  {
    label: 'Văn bản',
    items: [
      { label: 'Văn bản đến', path: '/incoming-documents', icon: FileText },
      { label: 'Văn bản đi', path: '/outgoing-documents', icon: Send }
    ]
  },
  {
    label: 'Cài đặt',
    items: [
      { label: 'Đơn vị / phòng ban', path: '/departments', icon: Building2 },
      { label: 'Người xử lý / người ký', path: '/people', icon: Users },
      { label: 'Cơ quan gửi / nhận', path: '/partners', icon: Building },
      { label: 'Yêu cầu xử lý', path: '/requirements', icon: CheckSquare },
      { label: 'Độ mật', path: '/confidentiality-levels', icon: Lock },
      { label: 'Loại tài liệu', path: '/document-types', icon: Files },
      { label: 'Mức độ khẩn', path: '/urgency-levels', icon: AlertCircle },
      { label: 'Hình thức gửi', path: '/delivery-methods', icon: Share2 }
    ]
  }
]

export default function Header() {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setOpen((isOpen) => !isOpen)
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [])

  const goToPage = (path: string) => {
    setOpen(false)
    navigate(path)
  }

  return (
    <>
      <Button
        variant="outline"
        type="button"
        onClick={() => setOpen(true)}
        className="flex w-full max-w-sm items-center gap-2"
        aria-label="Tìm kiếm trang"
      >
        <Search className="size-4" />
        <span className="flex-1 text-left text-xs text-muted-foreground">Tìm kiếm trang...</span>
        <CommandShortcut>⌘K</CommandShortcut>
      </Button>

      <CommandDialog
        open={open}
        onOpenChange={setOpen}
        title="Tìm kiếm trang"
        description="Tìm và mở một trang trong ứng dụng"
      >
        <Command>
          <CommandInput placeholder="Tìm kiếm trang..." />
          <CommandList>
            <CommandEmpty>Không tìm thấy trang.</CommandEmpty>
            {pageGroups.map((group, index) => (
              <div key={group.label}>
                {index > 0 && <CommandSeparator />}
                <CommandGroup heading={group.label}>
                  {group.items.map((item) => {
                    const Icon = item.icon
                    return (
                      <CommandItem
                        key={item.path}
                        value={item.label}
                        onSelect={() => goToPage(item.path)}
                      >
                        <Icon />
                        <span>{item.label}</span>
                      </CommandItem>
                    )
                  })}
                </CommandGroup>
              </div>
            ))}
          </CommandList>
        </Command>
      </CommandDialog>
    </>
  )
}
