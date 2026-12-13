import React, { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  X,
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
  Columns2,
  RotateCcw,
} from 'lucide-react'
import { ChordsViewer } from './ChordsViewer'
import {
  usePersonalization,
  MIN_FONT_SIZE,
  MAX_FONT_SIZE,
  MIN_TRANSPOSE,
  MAX_TRANSPOSE,
} from '../context/personalizationStore'
import type { Song } from '../types'

export interface FullscreenSongEntry {
  key: string
  song: Song
}

interface FullscreenSongModalProps {
  items: FullscreenSongEntry[]
  currentIndex: number
  onNavigate: (index: number) => void
  onClose: () => void
}

export const FullscreenSongModal: React.FC<FullscreenSongModalProps> = ({
  items,
  currentIndex,
  onNavigate,
  onClose,
}) => {
  const { fontSize, setFontSize, transpose, setTranspose } = usePersonalization()
  const [twoColumns, setTwoColumns] = useState(false)

  const safeIndex = Math.min(Math.max(0, currentIndex), Math.max(0, items.length - 1))
  const song = items[safeIndex]?.song
  const total = items.length
  const isFirst = safeIndex === 0
  const isLast = safeIndex >= total - 1

  // Keyboard navigation & quick controls
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowLeft' && !isFirst) onNavigate(safeIndex - 1)
      if (e.key === 'ArrowRight' && !isLast) onNavigate(safeIndex + 1)
      if (e.key === '+' || e.key === '=') setFontSize(fontSize + 1)
      if (e.key === '-') setFontSize(fontSize - 1)
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [safeIndex, isFirst, isLast, onClose, onNavigate, fontSize, setFontSize])

  // Lock body scroll while open
  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [])

  if (!song) return null

  const modal = (
    <div
      className="fixed inset-0 z-[100] flex flex-col bg-gray-950 text-white print:hidden"
      role="dialog"
      aria-modal="true"
      aria-label={`Presentación: ${song.name}`}
    >
      {/* Header */}
      <div className="border-b border-gray-800 bg-gray-950/95 px-3 sm:px-5 py-3 shrink-0 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex items-center justify-center w-9 h-9 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-300 hover:text-white transition-all shrink-0"
            title="Cerrar (Esc)"
            aria-label="Cerrar presentación"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="text-center min-w-0 px-2 flex-1">
            <h2 className="text-base sm:text-lg font-bold text-white truncate m-0 leading-tight">
              {song.name}
            </h2>
            {song.author && (
              <p className="text-xs text-gray-400 mt-0.5 truncate m-0">{song.author}</p>
            )}
          </div>

          <span className="shrink-0 text-xs font-semibold text-gray-300 bg-gray-800 px-3 py-1.5 rounded-xl tabular-nums">
            {safeIndex + 1} / {total}
          </span>
        </div>

        {/* Stage Quick Controls: Font size, Transpose, 2-Columns */}
        <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
          {/* Font size */}
          <div className="flex items-center gap-1 bg-gray-900 border border-gray-800 rounded-xl p-1">
            <button
              type="button"
              disabled={fontSize <= MIN_FONT_SIZE}
              onClick={() => setFontSize(fontSize - 1)}
              className="p-1.5 rounded-lg hover:bg-gray-800 text-gray-300 disabled:opacity-30 transition-colors"
              aria-label="Reducir tamaño de letra"
              title="Reducir letra (-)"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="px-2 font-mono font-semibold text-gray-300 tabular-nums">
              {fontSize}px
            </span>
            <button
              type="button"
              disabled={fontSize >= MAX_FONT_SIZE}
              onClick={() => setFontSize(fontSize + 1)}
              className="p-1.5 rounded-lg hover:bg-gray-800 text-gray-300 disabled:opacity-30 transition-colors"
              aria-label="Aumentar tamaño de letra"
              title="Aumentar letra (+)"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Transpose */}
          <div className="flex items-center gap-1 bg-gray-900 border border-gray-800 rounded-xl p-1">
            <button
              type="button"
              disabled={transpose <= MIN_TRANSPOSE}
              onClick={() => setTranspose(transpose - 1)}
              className="p-1.5 rounded-lg hover:bg-gray-800 text-gray-300 disabled:opacity-30 transition-colors"
              aria-label="Bajar medio tono"
              title="Bajar semitono"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span
              className={`px-2 font-mono font-bold tabular-nums ${
                transpose === 0 ? 'text-gray-300' : 'text-amber-400'
              }`}
            >
              Tono {transpose > 0 ? `+${transpose}` : transpose}
            </span>
            <button
              type="button"
              disabled={transpose >= MAX_TRANSPOSE}
              onClick={() => setTranspose(transpose + 1)}
              className="p-1.5 rounded-lg hover:bg-gray-800 text-gray-300 disabled:opacity-30 transition-colors"
              aria-label="Subir medio tono"
              title="Subir semitono"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
            {transpose !== 0 && (
              <button
                type="button"
                onClick={() => setTranspose(0)}
                className="p-1.5 rounded-lg hover:bg-gray-800 text-gray-400 hover:text-white transition-colors"
                title="Restablecer tono original"
                aria-label="Restablecer tono original"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Desktop 2-column reading toggle */}
          <button
            type="button"
            onClick={() => setTwoColumns(prev => !prev)}
            className={`hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl border font-semibold transition-colors ${
              twoColumns
                ? 'bg-blue-600/20 border-blue-500/50 text-blue-300'
                : 'bg-gray-900 border-gray-800 text-gray-400 hover:text-white'
            }`}
            title="Alternar vista en 2 columnas"
          >
            <Columns2 className="w-3.5 h-3.5" />
            <span>2 Columnas</span>
          </button>
        </div>
      </div>

      {/* Body: Desktop side arrows + full-width chords on mobile */}
      <div className="flex flex-1 items-stretch overflow-hidden">
        {total > 1 && (
          <button
            type="button"
            disabled={isFirst}
            onClick={() => onNavigate(safeIndex - 1)}
            className="hidden sm:flex shrink-0 items-center justify-center w-14 lg:w-16 bg-transparent hover:bg-gray-900 disabled:opacity-20 disabled:cursor-not-allowed text-gray-400 hover:text-white transition-all group"
            title="Canción anterior (←)"
            aria-label="Canción anterior"
          >
            <ChevronLeft className="w-7 h-7 group-hover:scale-110 transition-transform" />
          </button>
        )}

        <div className="flex-1 overflow-y-auto py-4 px-3 sm:py-6 sm:px-6">
          <div className="max-w-5xl mx-auto">
            <ChordsViewer
              chordsText={song.chords}
              twoColumns={twoColumns}
              darkSurface
            />
          </div>
        </div>

        {total > 1 && (
          <button
            type="button"
            disabled={isLast}
            onClick={() => onNavigate(safeIndex + 1)}
            className="hidden sm:flex shrink-0 items-center justify-center w-14 lg:w-16 bg-transparent hover:bg-gray-900 disabled:opacity-20 disabled:cursor-not-allowed text-gray-400 hover:text-white transition-all group"
            title="Siguiente canción (→)"
            aria-label="Siguiente canción"
          >
            <ChevronRight className="w-7 h-7 group-hover:scale-110 transition-transform" />
          </button>
        )}
      </div>

      {/* Footer: Mobile prev/next + Desktop jump dots */}
      {total > 1 && (
        <div className="border-t border-gray-800 bg-gray-950 px-3 py-2.5 sm:py-3 shrink-0">
          {/* Mobile controls */}
          <div className="flex sm:hidden items-center justify-between gap-2">
            <button
              type="button"
              disabled={isFirst}
              onClick={() => onNavigate(safeIndex - 1)}
              className="flex items-center gap-1 px-3.5 py-2 rounded-xl bg-gray-800 hover:bg-gray-700 disabled:opacity-30 text-sm font-semibold text-white transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Anterior</span>
            </button>
            <div className="flex items-center gap-1.5 overflow-x-auto max-w-[40vw] px-1">
              {items.map((item, idx) => (
                <button
                  type="button"
                  key={item.key}
                  onClick={() => onNavigate(idx)}
                  aria-label={`Ir a ${item.song.name}`}
                  className={`shrink-0 transition-all rounded-full ${
                    idx === safeIndex ? 'w-5 h-2 bg-blue-500' : 'w-2 h-2 bg-gray-600'
                  }`}
                />
              ))}
            </div>
            <button
              type="button"
              disabled={isLast}
              onClick={() => onNavigate(safeIndex + 1)}
              className="flex items-center gap-1 px-3.5 py-2 rounded-xl bg-gray-800 hover:bg-gray-700 disabled:opacity-30 text-sm font-semibold text-white transition-colors"
            >
              <span>Siguiente</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Desktop dots */}
          <div className="hidden sm:flex items-center justify-center gap-2">
            {items.map((item, idx) => (
              <button
                type="button"
                key={item.key}
                onClick={() => onNavigate(idx)}
                title={item.song.name}
                className={`transition-all rounded-full ${
                  idx === safeIndex
                    ? 'w-6 h-2.5 bg-blue-500'
                    : 'w-2.5 h-2.5 bg-gray-600 hover:bg-gray-400'
                }`}
                aria-label={`Ir a ${item.song.name}`}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  )

  return createPortal(modal, document.body)
}
