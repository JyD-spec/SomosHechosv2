import { createContext, useContext } from 'react'

export type ChordAlignment = 'left' | 'center' | 'right'
export type AppTheme = 'light' | 'dark'

export interface PersonalizationContextProps {
  fontSize: number
  alignChords: ChordAlignment
  transpose: number
  theme: AppTheme
  highlightChords: boolean
  setFontSize: (size: number) => void
  setAlignChords: (alignment: ChordAlignment) => void
  setTranspose: (steps: number) => void
  setTheme: (theme: AppTheme) => void
  toggleTheme: () => void
  setHighlightChords: (highlight: boolean) => void
  resetPreferences: () => void
}

export const DEFAULT_FONT_SIZE = 16
export const MIN_FONT_SIZE = 12
export const MAX_FONT_SIZE = 28
export const MIN_TRANSPOSE = -6
export const MAX_TRANSPOSE = 6

export const PersonalizationContext = createContext<PersonalizationContextProps | undefined>(undefined)

export const usePersonalization = () => {
  const context = useContext(PersonalizationContext)
  if (!context) {
    throw new Error('usePersonalization must be used within a PersonalizationProvider')
  }
  return context
}
