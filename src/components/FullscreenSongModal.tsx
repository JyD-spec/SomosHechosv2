import React, { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { X, ChevronLeft, ChevronRight } from 'lucide-react'
import { ChordsViewer } from './ChordsViewer'
import type { ServiceListItem } from '../types'

interface FullscreenSongModalProps {
  items: ServiceListItem[]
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
  const song = items[currentIndex]?.Canciones
  const total = items.length
  const isFirst = currentIndex === 0
  const isLast = currentIndex === total - 1

  // Keyboard navigation
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowLeft' && !isFirst) onNavigate(currentIndex - 1)
      if (e.key === 'ArrowRight' && !isLast) onNavigate(currentIndex + 1)
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [currentIndex, isFirst, isLast, onClose, onNavigate])

  // Lock body scroll while open
  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = '' }
  }, [])

  if (!song) return null

  const modal = (
    <div
      className="fixed inset-0 z-[9999] flex flex-col bg-gray-950 animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-label={`Presentación: ${song.name}`}
    >
      {/* ── Header ── */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-gray-800 shrink-0">
        {/* Close */}
        <button
          onClick={onClose}
          className="flex items-center justify-center w-9 h-9 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-400 hover:text-white transition-all"
          title="Cerrar (Esc)"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Song info */}
        <div className="text-center min-w-0 px-4">
          <h2 className="text-base sm:text-lg font-bold text-white truncate m-0 leading-tight">
            {song.name}
          </h2>
          {song.author && (
            <p className="text-xs text-gray-400 mt-0.5 truncate">{song.author}</p>
          )}
        </div>

        {/* Position indicator */}
        <span className="shrink-0 text-xs font-semibold text-gray-400 bg-gray-800 px-3 py-1.5 rounded-xl tabular-nums">
          {currentIndex + 1} / {total}
        </span>
      </div>

      {/* ── Body: prev button + chords + next button ── */}
      <div className="flex flex-1 items-stretch overflow-hidden">
        {/* Prev */}
        <button
          disabled={isFirst}
          onClick={() => onNavigate(currentIndex - 1)}
          className="shrink-0 flex items-center justify-center w-12 sm:w-16 bg-transparent hover:bg-gray-800 disabled:opacity-20 disabled:cursor-not-allowed text-gray-400 hover:text-white transition-all group"
          title="Canción anterior (←)"
          aria-label="Canción anterior"
        >
          <ChevronLeft className="w-7 h-7 group-hover:scale-110 transition-transform" />
        </button>

        {/* Chords area */}
        <div className="flex-1 overflow-y-auto py-6 px-2 sm:px-6">
          <ChordsViewer chordsText={song.chords} />
        </div>

        {/* Next */}
        <button
          disabled={isLast}
          onClick={() => onNavigate(currentIndex + 1)}
          className="shrink-0 flex items-center justify-center w-12 sm:w-16 bg-transparent hover:bg-gray-800 disabled:opacity-20 disabled:cursor-not-allowed text-gray-400 hover:text-white transition-all group"
          title="Siguiente canción (→)"
          aria-label="Siguiente canción"
        >
          <ChevronRight className="w-7 h-7 group-hover:scale-110 transition-transform" />
        </button>
      </div>

      {/* ── Footer: song title dots for quick jump ── */}
      {total > 1 && (
        <div className="flex items-center justify-center gap-2 py-3 border-t border-gray-800 shrink-0">
          {items.map((item, idx) => (
            <button
              key={item.id}
              onClick={() => onNavigate(idx)}
              title={item.Canciones?.name}
              className={`transition-all rounded-full ${
                idx === currentIndex
                  ? 'w-5 h-2.5 bg-blue-500'
                  : 'w-2.5 h-2.5 bg-gray-600 hover:bg-gray-400'
              }`}
              aria-label={`Ir a ${item.Canciones?.name}`}
            />
          ))}
        </div>
      )}
    </div>
  )

  return createPortal(modal, document.body)
}
