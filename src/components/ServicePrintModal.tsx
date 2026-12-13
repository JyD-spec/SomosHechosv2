import React, { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  Printer,
  X,
  Columns2,
  AlignJustify,
  Sparkles,
  FileText,
  Palette,
  Type,
} from 'lucide-react'
import type { Song } from '../types'
import { usePersonalization } from '../context/personalizationStore'
import { transposeText, isChordLine, isSectionHeaderLine } from '../utils/transposer'
import { computeSongPrintLayout, type ColumnMode } from '../utils/printLayout'

export interface PrintableSongEntry {
  key: string
  position?: number
  song: Song
}

interface ServicePrintModalProps {
  entries: PrintableSongEntry[]
  title?: string
  onClose: () => void
}

interface RenderedLinesProps {
  lines: string[]
  fontSizePt: number
  lineHeight: number
  colorChords: boolean
}

const RenderedPrintLines: React.FC<RenderedLinesProps> = ({
  lines,
  fontSizePt,
  lineHeight,
  colorChords,
}) => {
  return (
    <div
      style={{
        fontFamily:
          'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
        fontSize: `${fontSizePt}pt`,
        lineHeight,
      }}
    >
      {lines.map((line, idx) => {
        if (line.trim() === '') {
          return (
            <div key={idx} style={{ height: `${(fontSizePt * 0.58).toFixed(1)}pt` }} aria-hidden="true">
              {' '}
            </div>
          )
        }

        const chord = isChordLine(line)
        const section = !chord && isSectionHeaderLine(line)

        return (
          <div
            key={idx}
            style={{
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
              fontWeight: chord || section ? 700 : 400,
              color: chord
                ? colorChords
                  ? '#1d4ed8'
                  : '#111827'
                : section
                ? colorChords
                  ? '#4338ca'
                  : '#111827'
                : '#1f2937',
              textTransform: section ? 'uppercase' : 'none',
              letterSpacing: section ? '0.03em' : 'normal',
              marginTop: section ? `${(fontSizePt * 0.2).toFixed(1)}pt` : 0,
            }}
          >
            {line}
          </div>
        )
      })}
    </div>
  )
}

export const ServicePrintModal: React.FC<ServicePrintModalProps> = ({
  entries,
  title = 'Listado de Servicio',
  onClose,
}) => {
  const { transpose } = usePersonalization()
  const [globalMode, setGlobalMode] = useState<ColumnMode>('auto')
  const [perSongMode, setPerSongMode] = useState<Record<string, ColumnMode>>({})
  const [preferredFontPt, setPreferredFontPt] = useState<number>(10.5)
  const [colorChords, setColorChords] = useState<boolean>(true)
  const [includeCover, setIncludeCover] = useState<boolean>(false)

  // Close on Escape
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [onClose])

  // Lock body scroll
  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [])

  const todayFormatted = useMemo(() => {
    try {
      return new Intl.DateTimeFormat('es-MX', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(new Date())
    } catch {
      return new Date().toLocaleDateString()
    }
  }, [])

  const preparedSongs = useMemo(() => {
    return entries.map((entry, idx) => {
      const transposedChords = transposeText(entry.song.chords || '', transpose)
      const effectiveMode = perSongMode[entry.key] ?? globalMode
      const layout = computeSongPrintLayout(transposedChords, effectiveMode, preferredFontPt)
      return {
        ...entry,
        pageIndex: idx + 1,
        effectiveMode,
        layout,
      }
    })
  }, [entries, transpose, globalMode, perSongMode, preferredFontPt])

  const totalPages = preparedSongs.length + (includeCover && entries.length > 1 ? 1 : 0)
  const autoTwoColCount = preparedSongs.filter(s => s.layout.columns === 2).length

  const toggleSongColumns = (songKey: string, currentColumns: 1 | 2) => {
    setPerSongMode(prev => ({
      ...prev,
      [songKey]: currentColumns === 2 ? 'single' : 'double',
    }))
  }

  const handleGlobalModeChange = (mode: ColumnMode) => {
    setGlobalMode(mode)
    setPerSongMode({})
  }

  const handleTriggerPrint = () => {
    window.print()
  }

  const renderSongSheet = (
    item: (typeof preparedSongs)[number],
    sheetNumber: number,
    isPrintPortal: boolean
  ) => {
    const { song, position, layout } = item
    const displayPos = position ?? item.pageIndex

    return (
      <div
        key={`${isPrintPortal ? 'print' : 'preview'}-${item.key}`}
        className={isPrintPortal ? 'print-letter-page' : 'bg-white text-gray-900 flex flex-col'}
        style={
          isPrintPortal
            ? undefined
            : {
                width: '7.54in',
                height: '10.12in',
                padding: '0',
                boxSizing: 'border-box',
                overflow: 'hidden',
              }
        }
      >
        {/* Sheet Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: '12pt',
            paddingBottom: '7pt',
            marginBottom: '9pt',
            borderBottom: '1.5pt solid #1e3a8a',
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8pt', minWidth: 0 }}>
            {entries.length > 1 && (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '22pt',
                  height: '22pt',
                  borderRadius: '999px',
                  backgroundColor: colorChords ? '#1d4ed8' : '#111827',
                  color: '#ffffff',
                  fontWeight: 800,
                  fontSize: '10.5pt',
                  flexShrink: 0,
                }}
              >
                {displayPos}
              </span>
            )}
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  fontSize: '15pt',
                  fontWeight: 800,
                  color: '#111827',
                  lineHeight: 1.15,
                  letterSpacing: '-0.01em',
                }}
              >
                {song.name}
              </div>
              <div
                style={{
                  fontSize: '9pt',
                  color: '#4b5563',
                  marginTop: '2pt',
                }}
              >
                {song.author}
              </div>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-end',
              gap: '3pt',
              flexShrink: 0,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '5pt' }}>
              <span
                style={{
                  fontSize: '8pt',
                  fontWeight: 700,
                  padding: '2pt 7pt',
                  borderRadius: '999px',
                  border: `1pt solid ${
                    colorChords
                      ? song.type === 'Alabanza'
                        ? '#fdba74'
                        : '#93c5fd'
                      : '#9ca3af'
                  }`,
                  backgroundColor: colorChords
                    ? song.type === 'Alabanza'
                      ? '#fff7ed'
                      : '#eff6ff'
                    : '#f3f4f6',
                  color: colorChords
                    ? song.type === 'Alabanza'
                      ? '#c2410c'
                      : '#1d4ed8'
                    : '#111827',
                }}
              >
                {song.type}
              </span>
              {transpose !== 0 && (
                <span
                  style={{
                    fontSize: '8pt',
                    fontWeight: 700,
                    padding: '2pt 6pt',
                    borderRadius: '999px',
                    backgroundColor: '#fef3c7',
                    color: '#92400e',
                    border: '1pt solid #fcd34d',
                  }}
                >
                  Tono {transpose > 0 ? `+${transpose}` : transpose}
                </span>
              )}
            </div>
            <span style={{ fontSize: '7.5pt', color: '#6b7280' }}>
              HCC · {layout.columns === 2 ? '2 columnas' : '1 columna'}
            </span>
          </div>
        </div>

        {/* Sheet Body: 1 or 2 balanced columns */}
        <div style={{ flex: 1, minHeight: 0, overflow: 'hidden' }}>
          {layout.columns === 2 ? (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                columnGap: '18pt',
                height: '100%',
                alignItems: 'start',
              }}
            >
              <div
                style={{
                  minWidth: 0,
                  paddingRight: '9pt',
                  borderRight: '0.75pt solid #e5e7eb',
                }}
              >
                <RenderedPrintLines
                  lines={layout.leftLines}
                  fontSizePt={layout.fontSizePt}
                  lineHeight={layout.lineHeight}
                  colorChords={colorChords}
                />
              </div>
              <div style={{ minWidth: 0 }}>
                <RenderedPrintLines
                  lines={layout.rightLines}
                  fontSizePt={layout.fontSizePt}
                  lineHeight={layout.lineHeight}
                  colorChords={colorChords}
                />
              </div>
            </div>
          ) : (
            <RenderedPrintLines
              lines={layout.leftLines}
              fontSizePt={layout.fontSizePt}
              lineHeight={layout.lineHeight}
              colorChords={colorChords}
            />
          )}
        </div>

        {/* Sheet Footer */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingTop: '6pt',
            marginTop: '6pt',
            borderTop: '0.5pt solid #e5e7eb',
            fontSize: '7.5pt',
            color: '#6b7280',
            flexShrink: 0,
          }}
        >
          <span>Hechos Comunidad Cristiana · Cancionero Digital</span>
          <span>
            Hoja {sheetNumber} de {totalPages}
          </span>
        </div>
      </div>
    )
  }

  const renderCoverSheet = (isPrintPortal: boolean) => (
    <div
      key={isPrintPortal ? 'print-cover' : 'preview-cover'}
      className={isPrintPortal ? 'print-letter-page' : 'bg-white text-gray-900 flex flex-col'}
      style={
        isPrintPortal
          ? undefined
          : {
              width: '7.54in',
              height: '10.12in',
              boxSizing: 'border-box',
              overflow: 'hidden',
            }
      }
    >
      <div
        style={{
          borderBottom: '2pt solid #1d4ed8',
          paddingBottom: '12pt',
          marginBottom: '18pt',
        }}
      >
        <div style={{ fontSize: '9pt', fontWeight: 700, color: '#2563eb', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
          Hechos Comunidad Cristiana
        </div>
        <div style={{ fontSize: '22pt', fontWeight: 900, color: '#111827', marginTop: '4pt' }}>
          {title}
        </div>
        <div style={{ fontSize: '10pt', color: '#4b5563', marginTop: '4pt', textTransform: 'capitalize' }}>
          {todayFormatted} · {entries.length} {entries.length === 1 ? 'canto' : 'cantos'}
          {transpose !== 0 ? ` · Transposición global: ${transpose > 0 ? `+${transpose}` : transpose}` : ''}
        </div>
      </div>

      <div style={{ flex: 1 }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11pt' }}>
          <thead>
            <tr style={{ borderBottom: '1pt solid #d1d5db', textAlign: 'left', color: '#4b5563', fontSize: '9pt' }}>
              <th style={{ padding: '7pt 6pt', width: '36pt' }}>#</th>
              <th style={{ padding: '7pt 6pt' }}>Canción</th>
              <th style={{ padding: '7pt 6pt' }}>Autor</th>
              <th style={{ padding: '7pt 6pt', width: '90pt' }}>Tipo</th>
              <th style={{ padding: '7pt 6pt', width: '75pt', textAlign: 'right' }}>Formato</th>
            </tr>
          </thead>
          <tbody>
            {preparedSongs.map((item, idx) => (
              <tr key={item.key} style={{ borderBottom: '0.5pt solid #e5e7eb' }}>
                <td style={{ padding: '9pt 6pt', fontWeight: 800, color: '#1d4ed8' }}>
                  {item.position ?? idx + 1}
                </td>
                <td style={{ padding: '9pt 6pt', fontWeight: 700, color: '#111827' }}>
                  {item.song.name}
                </td>
                <td style={{ padding: '9pt 6pt', color: '#4b5563' }}>{item.song.author}</td>
                <td style={{ padding: '9pt 6pt', fontSize: '9.5pt', color: '#374151' }}>
                  {item.song.type}
                </td>
                <td style={{ padding: '9pt 6pt', textAlign: 'right', fontSize: '9pt', color: '#6b7280' }}>
                  {item.layout.columns === 2 ? '2 col' : '1 col'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          paddingTop: '8pt',
          borderTop: '0.5pt solid #e5e7eb',
          fontSize: '8pt',
          color: '#6b7280',
        }}
      >
        <span>Orden del servicio · Tamaño Carta (8.5&quot; × 11&quot;)</span>
        <span>Hoja 1 de {totalPages}</span>
      </div>
    </div>
  )

  // Print portal mounted directly under document.body for flawless browser pagination
  const printPortal = (
    <div id="print-portal" aria-hidden="true">
      {includeCover && entries.length > 1 && renderCoverSheet(true)}
      {preparedSongs.map((item, idx) =>
        renderSongSheet(item, idx + 1 + (includeCover && entries.length > 1 ? 1 : 0), true)
      )}
    </div>
  )

  // Interactive preview modal
  const previewModal = (
    <div
      className="fixed inset-0 z-[110] flex flex-col bg-gray-950/90 backdrop-blur-sm print:hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Vista previa de impresión"
    >
      {/* Top Action Bar */}
      <div className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 px-3 sm:px-6 py-3 shrink-0 shadow-sm">
        <div className="max-w-7xl mx-auto flex flex-col gap-3">
          {/* Row 1: Title + Main Print & Close Actions */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                <Printer className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white truncate m-0 leading-tight">
                  Imprimir — {title}
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400 truncate m-0">
                  Tamaño Carta · {totalPages} {totalPages === 1 ? 'hoja' : 'hojas'}
                  {autoTwoColCount > 0 && ` · ${autoTwoColCount} en 2 columnas`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleTriggerPrint}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold shadow-md shadow-blue-600/25 transition-all"
              >
                <Printer className="w-4 h-4" />
                <span>Imprimir / PDF</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
                title="Cerrar (Esc)"
                aria-label="Cerrar vista previa"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Row 2: Print Options */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {/* Column Mode */}
            <div className="flex items-center bg-gray-100 dark:bg-gray-800 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => handleGlobalModeChange('auto')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold transition-all ${
                  globalMode === 'auto'
                    ? 'bg-white dark:bg-gray-700 text-blue-600 dark:text-blue-300 shadow-sm'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Auto (2 col si es larga)</span>
              </button>
              <button
                type="button"
                onClick={() => handleGlobalModeChange('single')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold transition-all ${
                  globalMode === 'single'
                    ? 'bg-white dark:bg-gray-700 text-blue-600 dark:text-blue-300 shadow-sm'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                <AlignJustify className="w-3.5 h-3.5" />
                <span>1 col</span>
              </button>
              <button
                type="button"
                onClick={() => handleGlobalModeChange('double')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold transition-all ${
                  globalMode === 'double'
                    ? 'bg-white dark:bg-gray-700 text-blue-600 dark:text-blue-300 shadow-sm'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                <Columns2 className="w-3.5 h-3.5" />
                <span>2 col</span>
              </button>
            </div>

            {/* Base Font Size */}
            <div className="flex items-center gap-1 bg-gray-100 dark:bg-gray-800 px-2.5 py-1 rounded-xl text-gray-700 dark:text-gray-300">
              <Type className="w-3.5 h-3.5 text-blue-500" />
              <select
                value={preferredFontPt}
                onChange={e => setPreferredFontPt(parseFloat(e.target.value))}
                aria-label="Tamaño base de fuente para impresión"
                className="bg-transparent font-semibold focus:outline-none cursor-pointer"
              >
                <option value={9.5} className="dark:bg-gray-800">Compacto (9.5pt)</option>
                <option value={10.5} className="dark:bg-gray-800">Normal (10.5pt)</option>
                <option value={11.5} className="dark:bg-gray-800">Grande (11.5pt)</option>
              </select>
            </div>

            {/* Color vs Ink-saver */}
            <button
              type="button"
              onClick={() => setColorChords(prev => !prev)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-semibold border transition-all ${
                colorChords
                  ? 'border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                  : 'border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400'
              }`}
            >
              <Palette className="w-3.5 h-3.5" />
              <span>{colorChords ? 'Acordes en azul' : 'Blanco y negro'}</span>
            </button>

            {/* Optional cover index page */}
            {entries.length > 1 && (
              <button
                type="button"
                onClick={() => setIncludeCover(prev => !prev)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-semibold border transition-all ${
                  includeCover
                    ? 'border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300'
                    : 'border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>{includeCover ? 'Con portada índice' : 'Agregar índice'}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Scrollable Sheet Preview Workspace */}
      <div className="flex-1 overflow-y-auto px-3 sm:px-6 py-6">
        <div className="max-w-4xl mx-auto space-y-8">
          {/* Cover sheet preview */}
          {includeCover && entries.length > 1 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-gray-300 px-1">
                <span className="font-semibold">Hoja 1 · Portada / Índice del servicio</span>
                <span className="px-2 py-0.5 rounded-full bg-white/10">Carta (8.5&quot; × 11&quot;)</span>
              </div>
              <div className="overflow-x-auto pb-2 flex justify-center">
                <div className="bg-white rounded-md shadow-2xl p-[0.42in] shrink-0 origin-top">
                  {renderCoverSheet(false)}
                </div>
              </div>
            </div>
          )}

          {/* Individual Song Sheets */}
          {preparedSongs.map((item, idx) => {
            const sheetNum = idx + 1 + (includeCover && entries.length > 1 ? 1 : 0)
            const { layout } = item

            return (
              <div key={item.key} className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-200 px-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-white">
                      Hoja {sheetNum} · {item.song.name}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full font-semibold ${
                        layout.columns === 2
                          ? 'bg-indigo-500/30 text-indigo-200 border border-indigo-400/40'
                          : 'bg-white/10 text-gray-300'
                      }`}
                    >
                      {layout.columns === 2
                        ? layout.autoTriggeredTwoColumns
                          ? `2 columnas (auto · ${layout.totalLines} líneas · ${layout.fontSizePt}pt)`
                          : `2 columnas (${layout.fontSizePt}pt)`
                        : `1 columna (${layout.totalLines} líneas · ${layout.fontSizePt}pt)`}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleSongColumns(item.key, layout.columns)}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white font-semibold transition-colors"
                  >
                    {layout.columns === 2 ? (
                      <>
                        <AlignJustify className="w-3.5 h-3.5" />
                        <span>Forzar 1 columna</span>
                      </>
                    ) : (
                      <>
                        <Columns2 className="w-3.5 h-3.5" />
                        <span>Pasar a 2 columnas</span>
                      </>
                    )}
                  </button>
                </div>

                {/* True US Letter Aspect Container (scrolls horizontally on tiny phones while keeping exact scale) */}
                <div className="overflow-x-auto pb-2 flex justify-start sm:justify-center">
                  <div className="bg-white rounded-md shadow-2xl p-[0.42in] shrink-0">
                    {renderSongSheet(item, sheetNum, false)}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )

  return (
    <>
      {createPortal(previewModal, document.body)}
      {createPortal(printPortal, document.body)}
    </>
  )
}
