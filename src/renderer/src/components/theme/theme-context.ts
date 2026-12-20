import { createContext, use } from 'react'

export type Theme = 'light' | 'dark' | 'system'
export type ResolvedTheme = 'light' | 'dark'

export const THEME_STORAGE_KEY = 'qlcongvan:theme:v1'
export const COLOR_SCHEME_QUERY = '(prefers-color-scheme: dark)'

const THEME_COLOR_META: Record<ResolvedTheme, string> = {
  light: '#ffffff',
  dark: '#0a0a0a'
}

const VALID_THEMES = new Set<Theme>(['light', 'dark', 'system'])

const storageCache = new Map<string, Theme | null>()

export interface ThemeState {
  theme: Theme
  resolvedTheme: ResolvedTheme
}

export interface ThemeActions {
  setTheme: (theme: Theme) => void
  toggleTheme: () => void
}

export interface ThemeMeta {
  storageKey: string
}

export interface ThemeContextValue {
  state: ThemeState
  actions: ThemeActions
  meta: ThemeMeta
}

export const ThemeContext = createContext<ThemeContextValue | null>(null)

export function isTheme(value: unknown): value is Theme {
  return typeof value === 'string' && VALID_THEMES.has(value as Theme)
}

export function getSystemTheme(): ResolvedTheme {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return 'light'
  }
  return window.matchMedia(COLOR_SCHEME_QUERY).matches ? 'dark' : 'light'
}

export function resolveTheme(theme: Theme, systemTheme: ResolvedTheme): ResolvedTheme {
  return theme === 'system' ? systemTheme : theme
}

export function readStoredTheme(
  storageKey: string = THEME_STORAGE_KEY,
  fallback: Theme = 'system'
): Theme {
  if (storageCache.has(storageKey)) {
    return storageCache.get(storageKey) ?? fallback
  }

  try {
    const raw = window.localStorage.getItem(storageKey)
    const parsed = isTheme(raw) ? raw : null
    storageCache.set(storageKey, parsed)
    return parsed ?? fallback
  } catch {
    return fallback
  }
}

export function writeStoredTheme(theme: Theme, storageKey: string = THEME_STORAGE_KEY): void {
  storageCache.set(storageKey, theme)
  try {
    window.localStorage.setItem(storageKey, theme)
  } catch {
    // Ignore storage errors (private mode, quota exceeded, or disabled storage)
  }
}

export function invalidateStoredThemeCache(storageKey: string = THEME_STORAGE_KEY): void {
  storageCache.delete(storageKey)
}

export function applyThemeToDocument(resolvedTheme: ResolvedTheme): void {
  if (typeof document === 'undefined') return

  const root = document.documentElement
  root.classList.toggle('dark', resolvedTheme === 'dark')
  root.style.colorScheme = resolvedTheme

  const themeColorMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
  if (themeColorMeta) {
    themeColorMeta.content = THEME_COLOR_META[resolvedTheme]
  }
}

export function initializeTheme(
  storageKey: string = THEME_STORAGE_KEY,
  defaultTheme: Theme = 'system'
): void {
  const theme = readStoredTheme(storageKey, defaultTheme)
  applyThemeToDocument(resolveTheme(theme, getSystemTheme()))
}

export function useTheme(): ThemeContextValue {
  const context = use(ThemeContext)
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider')
  }
  return context
}
