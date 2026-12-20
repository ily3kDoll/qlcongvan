import './assets/main.css'

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router-dom'
import { routes } from './routes'
import { queryClient } from './lib/utils'
import { QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from './components/ui/sonner'
import { TooltipProvider } from './components/ui/tooltip'
import { initializeTheme } from './components/theme/theme-context'
import { ThemeProvider } from './components/theme/theme-provider'

initializeTheme()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider defaultTheme="system">
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <RouterProvider router={routes} />
        </TooltipProvider>

        <Toaster />
      </QueryClientProvider>
    </ThemeProvider>
  </StrictMode>
)
