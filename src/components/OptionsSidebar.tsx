import React, { useState, useEffect } from 'react'
import {
  usePersonalization,
  DEFAULT_FONT_SIZE,
  MIN_FONT_SIZE,
  MAX_FONT_SIZE,
  MIN_TRANSPOSE,
  MAX_TRANSPOSE,
  type ChordAlignment,
} from '../context/personalizationStore'
import {
  Settings,
  X,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Plus,
  Minus,
  Type,
  Sparkles,
  RotateCcw,
} from 'lucide-react'

export const OptionsSidebar: React.FC = () => {
  const {
    fontSize,
    setFontSize,
    alignChords,
    setAlignChords,
    transpose,
    setTranspose,
    highlightChords,
    setHighlightChords,
    resetPreferences,
  } = usePersonalization()

  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen])

  const alignments: { value: ChordAlignment; label: string; icon: React.ReactNode }[] = [
    { value: 'left', label: 'Izquierda', icon: <AlignLeft className="w-4 h-4" /> },
    { value: 'center', label: 'Centro', icon: <AlignCenter className="w-4 h-4" /> },
    { value: 'right', label: 'Derecha', icon: <AlignRight className="w-4 h-4" /> },
  ]

  const handleTranspose = (change: number) => {
    const newVal = transpose + change
    if (newVal >= MIN_TRANSPOSE && newVal <= MAX_TRANSPOSE) {
      setTranspose(newVal)
    }
  }

  const hasCustomSettings =
    fontSize !== DEFAULT_FONT_SIZE ||
    alignChords !== 'left' ||
    transpose !== 0 ||
    !highlightChords

  return (
    <>
      {/* Floating Toggle Button */}
      <button
        type="button"
        onClick={() => setIsOpen(prev => !prev)}
        className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 p-3.5 sm:p-4 rounded-full bg-blue-600 hover:bg-blue-700 text-white shadow-xl shadow-blue-600/30 hover:scale-105 active:scale-95 transition-all duration-200 print:hidden"
        title="Personalizar visualización"
        aria-label="Personalizar visualización"
        aria-expanded={isOpen}
      >
        {isOpen ? <X className="w-5 h-5 sm:w-6 sm:h-6" /> : <Settings className="w-5 h-5 sm:w-6 sm:h-6 animate-spin-slow" />}
        {transpose !== 0 && !isOpen && (
          <span className="absolute -top-1 -left-1 px-1.5 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-extrabold shadow tabular-nums">
            {transpose > 0 ? `+${transpose}` : transpose}
          </span>
        )}
      </button>

      {/* Backdrop overlay */}
      {isOpen && (
        <div
          onClick={() => setIsOpen(false)}
          className="fixed inset-0 z-50 bg-black/30 dark:bg-black/50 backdrop-blur-[2px] transition-opacity duration-300 print:hidden"
          aria-hidden="true"
        />
      )}

      {/* Sidebar Panel */}
      <aside
        className={`fixed inset-y-0 right-0 z-[60] w-80 max-w-[90vw] bg-white/95 dark:bg-gray-900/95 backdrop-blur-md shadow-2xl border-l border-gray-200 dark:border-gray-800 transition-transform duration-300 print:hidden ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
        aria-label="Panel de personalización"
      >
        <div className="h-full flex flex-col justify-between p-5 sm:p-6 overflow-y-auto">
          <div>
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-gray-200 dark:border-gray-800">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2 m-0">
                <Settings className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                Personalizar Vista
              </h3>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 hover:text-gray-700 dark:hover:text-gray-200 transition-colors"
                aria-label="Cerrar panel"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Font Size Option */}
            <div className="py-5 border-b border-gray-200 dark:border-gray-800">
              <div className="flex items-center justify-between mb-2.5">
                <label
                  htmlFor="font-size-slider"
                  className="text-sm font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-1.5"
                >
                  <Type className="w-4 h-4 text-blue-500" />
                  Tamaño de letra
                </label>
                <span className="text-xs font-mono font-semibold bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 px-2.5 py-0.5 rounded-full tabular-nums">
                  {fontSize}px
                </span>
              </div>
              <input
                id="font-size-slider"
                type="range"
                min={MIN_FONT_SIZE}
                max={MAX_FONT_SIZE}
                value={fontSize}
                onChange={e => setFontSize(parseInt(e.target.value, 10))}
                className="w-full h-2 bg-gray-200 dark:bg-gray-800 rounded-lg appearance-none cursor-pointer accent-blue-600"
              />
              <div className="flex justify-between text-[11px] text-gray-400 mt-1.5">
                <span>Pequeño ({MIN_FONT_SIZE}px)</span>
                <span>Grande ({MAX_FONT_SIZE}px)</span>
              </div>
            </div>

            {/* Chord Alignment Option */}
            <div className="py-5 border-b border-gray-200 dark:border-gray-800">
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                Alineación de acordes
              </label>
              <div className="grid grid-cols-3 gap-2">
                {alignments.map(align => (
                  <button
                    type="button"
                    key={align.value}
                    onClick={() => setAlignChords(align.value)}
                    className={`flex flex-col items-center gap-1 p-2.5 rounded-xl text-xs font-semibold border transition-all duration-200 ${
                      alignChords === align.value
                        ? 'border-blue-600 dark:border-blue-400 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                        : 'border-gray-200 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/60 text-gray-600 dark:text-gray-400'
                    }`}
                  >
                    {align.icon}
                    <span>{align.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Highlight Chords Toggle */}
            <div className="py-5 border-b border-gray-200 dark:border-gray-800">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-blue-500" />
                    Resaltar acordes
                  </div>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                    Destaca las líneas de acordes y secciones en color.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={highlightChords}
                  onClick={() => setHighlightChords(!highlightChords)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ${
                    highlightChords ? 'bg-blue-600' : 'bg-gray-300 dark:bg-gray-700'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200 ${
                      highlightChords ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* Transposition Option */}
            <div className="py-5">
              <div className="flex items-center justify-between mb-3">
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                  Transponer tono
                </label>
                <span
                  className={`text-xs font-mono font-bold px-2.5 py-0.5 rounded-full tabular-nums ${
                    transpose === 0
                      ? 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400'
                      : transpose > 0
                      ? 'bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400'
                      : 'bg-amber-100 dark:bg-amber-950/50 text-amber-700 dark:text-amber-400'
                  }`}
                >
                  {transpose > 0 ? `+${transpose}` : transpose} semitonos
                </span>
              </div>
              <div className="flex items-center justify-between gap-2.5">
                <button
                  type="button"
                  disabled={transpose <= MIN_TRANSPOSE}
                  onClick={() => handleTranspose(-1)}
                  className="flex-1 flex items-center justify-center p-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                  aria-label="Bajar medio tono"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setTranspose(0)}
                  disabled={transpose === 0}
                  className="px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-xs font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-40 transition-all"
                >
                  Original
                </button>
                <button
                  type="button"
                  disabled={transpose >= MAX_TRANSPOSE}
                  onClick={() => handleTranspose(1)}
                  className="flex-1 flex items-center justify-center p-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                  aria-label="Subir medio tono"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Footer / Reset */}
          <div className="space-y-3 border-t border-gray-200 dark:border-gray-800 pt-4 mt-4">
            {hasCustomSettings && (
              <button
                type="button"
                onClick={resetPreferences}
                className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border border-gray-200 dark:border-gray-700 text-xs font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Restablecer valores predeterminados
              </button>
            )}
            <p className="text-[11px] text-gray-400 text-center m-0">
              Los cambios se guardan automáticamente en este dispositivo.
            </p>
          </div>
        </div>
      </aside>
    </>
  )
}
