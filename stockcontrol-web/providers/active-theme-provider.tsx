"use client"

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react"

const STORAGE_KEY = "sc_color_theme"
const DEFAULT_THEME = "default"

type ThemeContextType = {
  activeTheme: string
  setActiveTheme: (theme: string) => void
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined)

export function ActiveThemeProvider({
  children,
  initialTheme,
}: {
  children: ReactNode
  initialTheme?: string
}) {
  const [activeTheme, setActiveThemeState] = useState<string>(
    () => initialTheme || DEFAULT_THEME
  )

  // Hydrate from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved && saved !== activeTheme) {
      setActiveThemeState(saved)
    }
  }, [])

  function setActiveTheme(theme: string) {
    setActiveThemeState(theme)
    localStorage.setItem(STORAGE_KEY, theme)
  }

  // Apply theme class to <html> (same element as .dark from next-themes)
  useEffect(() => {
    const el = document.documentElement
    Array.from(el.classList)
      .filter((className) => className.startsWith("theme-"))
      .forEach((className) => {
        el.classList.remove(className)
      })
    if (activeTheme !== "default") {
      el.classList.add(`theme-${activeTheme}`)
    }
  }, [activeTheme])

  return (
    <ThemeContext.Provider value={{ activeTheme, setActiveTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useThemeConfig() {
  const context = useContext(ThemeContext)
  if (context === undefined) {
    throw new Error("useThemeConfig must be used within an ActiveThemeProvider")
  }
  return context
}
