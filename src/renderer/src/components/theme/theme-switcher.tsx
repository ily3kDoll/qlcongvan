import { Monitor, Moon, Sun, type LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { isTheme, useTheme, type Theme } from './theme-context'

interface ThemeOption {
  value: Theme
  label: string
  icon: LucideIcon
}

const THEME_OPTIONS: readonly ThemeOption[] = [
  { value: 'light', label: 'Sáng', icon: Sun },
  { value: 'dark', label: 'Tối', icon: Moon },
  { value: 'system', label: 'Hệ thống', icon: Monitor }
]

export interface ThemeSwitcherProps {
  align?: 'start' | 'center' | 'end'
}

export function ThemeSwitcher({ align = 'end' }: ThemeSwitcherProps): React.JSX.Element {
  const {
    state: { theme, resolvedTheme },
    actions: { setTheme }
  } = useTheme()

  const handleThemeChange = (value: string): void => {
    if (isTheme(value)) {
      setTheme(value)
    }
  }

  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              size="icon-sm"
              type="button"
              aria-label="Chuyển đổi giao diện sáng tối"
            >
              {resolvedTheme === 'dark' ? <Moon aria-hidden="true" /> : <Sun aria-hidden="true" />}
              <span className="sr-only">Chuyển đổi giao diện sáng tối</span>
            </Button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent>Giao diện</TooltipContent>
      </Tooltip>

      <DropdownMenuContent align={align} className="w-36">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Giao diện</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuRadioGroup value={theme} onValueChange={handleThemeChange}>
            {THEME_OPTIONS.map((option) => {
              const Icon = option.icon
              return (
                <DropdownMenuRadioItem key={option.value} value={option.value}>
                  <Icon aria-hidden="true" />
                  <span>{option.label}</span>
                </DropdownMenuRadioItem>
              )
            })}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
