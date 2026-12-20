import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ChevronDown, FolderOpen } from 'lucide-react'
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar
} from '@/components/ui/sidebar'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import bo_cong_an_jpg from '@/assets/bca.png'
import { navigationGroups, type NavigationGroup } from '@/lib/navigation'

function CollapsedGroupMenu({
  group,
  pathname
}: {
  group: NavigationGroup
  pathname: string
}): React.JSX.Element {
  const [menuOpen, setMenuOpen] = useState(false)
  const GroupIcon = group.icon ?? group.items[0]?.icon ?? FolderOpen
  const isGroupActive = group.items.some((item) => item.path === pathname)

  return (
    <SidebarMenuItem>
      <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
        <Tooltip open={menuOpen ? false : undefined}>
          <TooltipTrigger asChild>
            <DropdownMenuTrigger asChild>
              <SidebarMenuButton isActive={isGroupActive} aria-label={group.label}>
                <GroupIcon aria-hidden="true" />
                <span>{group.label}</span>
              </SidebarMenuButton>
            </DropdownMenuTrigger>
          </TooltipTrigger>
          <TooltipContent side="right" align="center">
            {group.label}
          </TooltipContent>
        </Tooltip>
        <DropdownMenuContent side="right" align="start" sideOffset={8} className="w-auto min-w-52">
          <DropdownMenuGroup>
            <DropdownMenuLabel>{group.label}</DropdownMenuLabel>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            {group.items.map((item) => {
              const Icon = item.icon
              const isItemActive = pathname === item.path
              return (
                <DropdownMenuItem key={item.path} asChild>
                  <Link
                    to={item.path}
                    className={cn(isItemActive && 'bg-accent font-medium text-accent-foreground')}
                  >
                    <Icon aria-hidden="true" />
                    <span>{item.label}</span>
                  </Link>
                </DropdownMenuItem>
              )
            })}
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </SidebarMenuItem>
  )
}

export function AppSidebar(): React.JSX.Element {
  const { state, isMobile } = useSidebar()
  const { pathname } = useLocation()
  const isIconCollapsed = state === 'collapsed' && !isMobile

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(navigationGroups.map((group) => [group.label, true]))
  )

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="flex flex-row items-center gap-2">
        <img
          src={bo_cong_an_jpg}
          alt="Biểu trưng Bộ Công an"
          width={48}
          height={40}
          className="h-10 w-12 shrink-0 rounded-lg object-cover group-data-[collapsible=icon]:size-8"
        />
        <div className="grid min-w-0 flex-1 text-left text-sm leading-tight group-data-[collapsible=icon]:hidden">
          <span className="truncate font-semibold">Cục C10</span>
          <span className="truncate text-xs">Trại giam Kênh 5</span>
        </div>
      </SidebarHeader>
      <SidebarContent>
        {isIconCollapsed ? (
          <SidebarGroup>
            <SidebarMenu className="gap-1">
              {navigationGroups.map((group) => {
                if (group.label === 'Điều hướng') {
                  return group.items.map((item) => {
                    const Icon = item.icon
                    return (
                      <SidebarMenuItem key={item.path}>
                        <SidebarMenuButton
                          asChild
                          tooltip={item.label}
                          isActive={pathname === item.path}
                        >
                          <Link to={item.path}>
                            <Icon aria-hidden="true" />
                            <span>{item.label}</span>
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    )
                  })
                }

                return <CollapsedGroupMenu key={group.label} group={group} pathname={pathname} />
              })}
            </SidebarMenu>
          </SidebarGroup>
        ) : (
          navigationGroups.map((group) => {
            const menu = (
              <SidebarMenu>
                {group.items.map((item) => {
                  const Icon = item.icon
                  return (
                    <SidebarMenuItem key={item.path}>
                      <SidebarMenuButton
                        asChild
                        tooltip={item.label}
                        isActive={pathname === item.path}
                      >
                        <Link to={item.path}>
                          <Icon aria-hidden="true" />
                          <span>{item.label}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )
                })}
              </SidebarMenu>
            )

            if (group.label === 'Điều hướng') {
              return <SidebarGroup key={group.label}>{menu}</SidebarGroup>
            }

            return (
              <Collapsible
                key={group.label}
                open={openGroups[group.label] ?? true}
                onOpenChange={(nextOpen) =>
                  setOpenGroups((current) => ({ ...current, [group.label]: nextOpen }))
                }
                className="group/collapsible"
              >
                <SidebarGroup>
                  <SidebarGroupLabel
                    asChild
                    className="cursor-pointer text-sm hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                  >
                    <CollapsibleTrigger>
                      {group.label}
                      <ChevronDown
                        aria-hidden="true"
                        className="ml-auto transition-transform group-data-[state=open]/collapsible:rotate-180"
                      />
                    </CollapsibleTrigger>
                  </SidebarGroupLabel>
                  <CollapsibleContent className="overflow-hidden data-[state=closed]:animate-collapsible-up data-[state=open]:animate-collapsible-down">
                    {menu}
                  </CollapsibleContent>
                </SidebarGroup>
              </Collapsible>
            )
          })
        )}
      </SidebarContent>
    </Sidebar>
  )
}
