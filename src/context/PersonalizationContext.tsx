import React, { useState, useEffect, useCallback } from 'react'
import {
  PersonalizationContext,
  DEFAULT_FONT_SIZE,
  MIN_FONT_SIZE,
  MAX_FONT_SIZE,
  MIN_TRANSPOSE,
  MAX_TRANSPOSE,
  type ChordAlignment,
  type AppTheme,
} from './personalizationStore'

function readBoundedInt(key: string, fallback: number, min: number, max: number): number {
  try {
    const saved = localStorage.getItem(key)
    if (!saved) return fallback
    const parsed = parseInt(saved, 10)
    if (Number.isNaN(parsed)) return fallback
    return Math.min(max, Math.max(min, parsed))
  } catch {
    return fallback
  }
}

function readAlignment(): ChordAlignment {
  try {
    const saved = localStorage.getItem('align_chords')
    if (saved === 'left' || saved === 'center' || saved === 'right') {
      return saved
    }
  } catch {
    // ignore storage errors
  }
  return 'left'
}

function readHighlightChords(): boolean {
  try {
    const saved = localStorage.getItem('highlight_chords')
    if (saved === null) return true
    return saved === 'true'
  } catch {
    return true
  }
}

function readTheme(): AppTheme {
  try {
    const saved = localStorage.getItem('theme')
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    // ignore storage errors
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export const PersonalizationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [fontSize, setFontSizeState] = useState<number>(() =>
    readBoundedInt('font_size', DEFAULT_FONT_SIZE, MIN_FONT_SIZE, MAX_FONT_SIZE)
  )
  const [alignChords, setAlignChordsState] = useState<ChordAlignment>(readAlignment)
  const [transpose, setTransposeState] = useState<number>(() =>
    readBoundedInt('transpose', 0, MIN_TRANSPOSE, MAX_TRANSPOSE)
  )
  const [highlightChords, setHighlightChordsState] = useState<boolean>(readHighlightChords)
  const [theme, setThemeState] = useState<AppTheme>(readTheme)

  useEffect(() => {
    const root = window.document.documentElement
    root.classList.remove('light', 'dark')
    root.classList.add(theme)
    try {
      localStorage.setItem('theme', theme)
    } catch {
      // ignore storage errors
    }
  }, [theme])

  const setFontSize = useCallback((size: number) => {
    const bounded = Math.min(MAX_FONT_SIZE, Math.max(MIN_FONT_SIZE, Math.round(size)))
    setFontSizeState(bounded)
    try {
      localStorage.setItem('font_size', bounded.toString())
    } catch {
      // ignore
    }
  }, [])

  const setAlignChords = useCallback((alignment: ChordAlignment) => {
    setAlignChordsState(alignment)
    try {
      localStorage.setItem('align_chords', alignment)
    } catch {
      // ignore
    }
  }, [])

  const setTranspose = useCallback((steps: number) => {
    const bounded = Math.min(MAX_TRANSPOSE, Math.max(MIN_TRANSPOSE, Math.round(steps)))
    setTransposeState(bounded)
    try {
      localStorage.setItem('transpose', bounded.toString())
    } catch {
      // ignore
    }
  }, [])

  const setHighlightChords = useCallback((highlight: boolean) => {
    setHighlightChordsState(highlight)
    try {
      localStorage.setItem('highlight_chords', String(highlight))
    } catch {
      // ignore
    }
  }, [])

  const setTheme = useCallback((newTheme: AppTheme) => {
    setThemeState(newTheme)
  }, [])

  const toggleTheme = useCallback(() => {
    setThemeState(prev => (prev === 'light' ? 'dark' : 'light'))
  }, [])

  const resetPreferences = useCallback(() => {
    setFontSize(DEFAULT_FONT_SIZE)
    setAlignChords('left')
    setTranspose(0)
    setHighlightChords(true)
  }, [setFontSize, setAlignChords, setTranspose, setHighlightChords])

  return (
    <PersonalizationContext.Provider
      value={{
        fontSize,
        alignChords,
        transpose,
        theme,
        highlightChords,
        setFontSize,
        setAlignChords,
        setTranspose,
        setTheme,
        toggleTheme,
        setHighlightChords,
        resetPreferences,
      }}
    >
      {children}
    </PersonalizationContext.Provider>
  )
}
