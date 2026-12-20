import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Clock as ClockIcon, Search } from 'lucide-react'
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
import { navigationGroups } from '@/lib/navigation'
import { DatabaseManagerDropdown } from '../database-manage'
import { ThemeSwitcher } from '../theme/theme-switcher'

const pad = (value: number): string => String(value).padStart(2, '0')

function Clock(): React.JSX.Element {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  const hours = pad(now.getHours())
  const minutes = pad(now.getMinutes())
  const seconds = pad(now.getSeconds())
  const date = now.toLocaleDateString('vi-VN', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit'
  })

  return (
    <div className="flex shrink-0 items-center gap-2 rounded-md border bg-card px-2 py-1 text-xs shadow-xs">
      <ClockIcon className="size-3.5 text-primary" aria-hidden="true" />
      <span className="font-semibold tabular-nums">
        {hours}:{minutes}:{seconds}
      </span>
      <span className="hidden text-muted-foreground capitalize sm:inline">{date}</span>
    </div>
  )
}

export default function Header(): React.JSX.Element {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent): void => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setOpen((isOpen) => !isOpen)
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [])

  const goToPage = (path: string): void => {
    setOpen(false)
    navigate(path)
  }

  return (
    <>
      <div className="flex w-full items-center justify-between gap-4">
        <Button
          variant="outline"
          type="button"
          onClick={() => setOpen(true)}
          className="flex w-full max-w-sm min-w-0 items-center gap-2"
          aria-label="Tìm kiếm trang"
        >
          <Search className="size-4" />
          <span className="flex-1 text-left text-xs text-muted-foreground">Tìm kiếm trang...</span>
          <CommandShortcut>⌘K</CommandShortcut>
        </Button>
        <div className="flex items-center gap-1.5">
          <DatabaseManagerDropdown />
          <ThemeSwitcher />
          <Clock />
        </div>
      </div>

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
            {navigationGroups.map((group, index): React.JSX.Element => (
              <div key={group.label}>
                {index > 0 && <CommandSeparator />}
                <CommandGroup heading={group.label}>
                  {group.items.map((item): React.JSX.Element => {
                    const Icon = item.icon
                    return (
                      <CommandItem
                        key={item.path}
                        value={item.label}
                        onSelect={() => goToPage(item.path)}
                      >
                        <Icon aria-hidden="true" />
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
