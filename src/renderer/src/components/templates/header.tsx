import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search } from 'lucide-react'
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
