import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar'
import { AppSidebar } from './app-sidebar'
import { Outlet } from 'react-router-dom'
import Header from './header'

export function Layout(): React.JSX.Element {
  return (
    <SidebarProvider>
      <AppSidebar />
      <div className="flex min-h-svh min-w-0 flex-1 flex-col overflow-x-hidden">
        <a
          href="#main-content"
          className="sr-only z-50 rounded-md bg-background px-3 py-2 text-sm focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          Bỏ qua đến nội dung chính
        </a>
        <header className="flex min-h-14 w-full items-center gap-2 border-b px-3 sm:px-5">
          <SidebarTrigger />
          <Header />
        </header>
        <main id="main-content" className="min-w-0 flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </SidebarProvider>
  )
}
