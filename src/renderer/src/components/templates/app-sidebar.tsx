import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem
} from '@/components/ui/sidebar'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Link } from 'react-router-dom'
import { ChevronDown } from 'lucide-react'
import bo_cong_an_jpg from '@/assets/bca.png'
import { navigationGroups } from '@/lib/navigation'

export function AppSidebar(): React.JSX.Element {
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="flex flex-row items-center gap-2">
        <img
          src={bo_cong_an_jpg}
          alt="Biểu trưng Bộ Công an"
          width={48}
          height={40}
          className="h-10 w-12 rounded-lg object-cover"
        />
        <div className="grid min-w-0 flex-1 text-left text-sm leading-tight">
          <span className="truncate font-semibold">Cục C10</span>
          <span className="truncate text-xs">Trại giam Kênh 5</span>
        </div>
      </SidebarHeader>
      <SidebarContent>
        {navigationGroups.map((group) => {
          const menu = (
            <SidebarMenu>
              {group.items.map((item) => {
                const Icon = item.icon
                return (
                  <SidebarMenuItem key={item.path}>
                    <SidebarMenuButton asChild tooltip={item.label}>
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
            <Collapsible key={group.label} defaultOpen className="group/collapsible">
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
        })}
      </SidebarContent>
      
    </Sidebar>
  )
}
