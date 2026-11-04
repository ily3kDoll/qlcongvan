import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar'
import { AppSidebar } from './app-sidebar'
import { Outlet } from 'react-router-dom'
import Header from './header'

export function Layout() {
  return (
    <SidebarProvider>
      <AppSidebar />
      <main className="w-full overflow-hidden">
        <header className="flex min-h-10 w-full items-center border-b-2 px-2">
          <SidebarTrigger />
          <Header />
        </header>
        <div className="m-2">
          <Outlet />
        </div>
      </main>
    </SidebarProvider>
  )
}
