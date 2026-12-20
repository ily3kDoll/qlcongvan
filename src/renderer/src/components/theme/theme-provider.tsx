import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode
} from 'react'
import {
  applyThemeToDocument,
  COLOR_SCHEME_QUERY,
  getSystemTheme,
  invalidateStoredThemeCache,
  isTheme,
  readStoredTheme,
  resolveTheme,
  THEME_STORAGE_KEY,
  ThemeContext,
  writeStoredTheme,
  type ResolvedTheme,
  type Theme,
  type ThemeContextValue
} from './theme-context'

function subscribeSystemTheme(callback: () => void): () => void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return () => undefined
  }

  const mediaQuery = window.matchMedia(COLOR_SCHEME_QUERY)
  mediaQuery.addEventListener('change', callback)
  return () => mediaQuery.removeEventListener('change', callback)
}

function getServerSystemTheme(): ResolvedTheme {
  return 'light'
}

export interface ThemeProviderProps {
  children: ReactNode
  defaultTheme?: Theme
  storageKey?: string
}

export function ThemeProvider({
  children,
  defaultTheme = 'system',
  storageKey = THEME_STORAGE_KEY
}: ThemeProviderProps): React.JSX.Element {
  const [theme, setThemeState] = useState<Theme>(() => readStoredTheme(storageKey, defaultTheme))

  const systemTheme = useSyncExternalStore(
    subscribeSystemTheme,
    getSystemTheme,
    getServerSystemTheme
  )

  const resolvedTheme = resolveTheme(theme, systemTheme)

  useEffect(() => {
    applyThemeToDocument(resolvedTheme)
  }, [resolvedTheme])

  useEffect(() => {
    const handleStorage = (event: StorageEvent): void => {
      if (event.key !== storageKey) return
      invalidateStoredThemeCache(storageKey)
      setThemeState(isTheme(event.newValue) ? event.newValue : defaultTheme)
    }

    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [defaultTheme, storageKey])

  const setTheme = useCallback(
    (nextTheme: Theme): void => {
      writeStoredTheme(nextTheme, storageKey)
      setThemeState(nextTheme)
    },
    [storageKey]
  )

  const toggleTheme = useCallback((): void => {
    setThemeState((currentTheme) => {
      const currentResolved = resolveTheme(currentTheme, getSystemTheme())
      const nextTheme: Theme = currentResolved === 'dark' ? 'light' : 'dark'
      writeStoredTheme(nextTheme, storageKey)
      return nextTheme
    })
  }, [storageKey])

  const contextValue = useMemo<ThemeContextValue>(
    () => ({
      state: {
        theme,
        resolvedTheme
      },
      actions: {
        setTheme,
        toggleTheme
      },
      meta: {
        storageKey
      }
    }),
    [resolvedTheme, setTheme, storageKey, theme, toggleTheme]
  )

  return <ThemeContext value={contextValue}>{children}</ThemeContext>
}
