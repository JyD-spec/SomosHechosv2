import React, { useEffect, useState, useCallback, useMemo } from 'react'
import { supabase } from '../lib/supabaseClient'
import type { ServiceListItem, Song } from '../types'
import {
  ArrowUp,
  ArrowDown,
  Trash2,
  Eye,
  EyeOff,
  Loader2,
  Music,
  AlertCircle,
  Maximize2,
  Printer,
  Copy,
  RefreshCw,
  ChevronsUpDown,
} from 'lucide-react'
import { ChordsViewer } from '../components/ChordsViewer'
import { FullscreenSongModal } from '../components/FullscreenSongModal'
import { ServicePrintModal, type PrintableSongEntry } from '../components/ServicePrintModal'
import { useAppFeedback } from '../context/appFeedbackStore'
import { getErrorMessage } from '../utils/helpers'

interface ServiceListProps {
  onNavigate: (route: string) => void
}

export const ServiceList: React.FC<ServiceListProps> = ({ onNavigate }) => {
  const { showToast, setServiceCount } = useAppFeedback()
  const [items, setItems] = useState<ServiceListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [updatingId, setUpdatingId] = useState<number | null>(null)
  const [visibleChords, setVisibleChords] = useState<Record<number, boolean>>({})
  const [fullscreenIndex, setFullscreenIndex] = useState<number | null>(null)
  const [printEntries, setPrintEntries] = useState<PrintableSongEntry[] | null>(null)
  const [printTitle, setPrintTitle] = useState<string>('Listado de Servicio')

  const loadServiceList = useCallback(async () => {
    const { data, error: fetchError } = await supabase
      .from('ListadoDeServicio')
      .select('*, Canciones:cancion_id(*)')
      .order('posicion_id', { ascending: true })

    if (fetchError) throw fetchError
    return (data || []) as ServiceListItem[]
  }, [])

  const refreshList = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await loadServiceList()
      setItems(data)
      setServiceCount(data.length)
      setVisibleChords(prev => {
        const next: Record<number, boolean> = {}
        data.forEach(item => {
          next[item.id] = prev[item.id] ?? true
        })
        return next
      })
    } catch (err: unknown) {
      console.error('Error fetching service list:', err)
      setError(getErrorMessage(err, 'No se pudo cargar el listado de servicio.'))
    } finally {
      setLoading(false)
    }
  }, [loadServiceList, setServiceCount])

  useEffect(() => {
    let active = true
    const init = async () => {
      try {
        const data = await loadServiceList()
        if (!active) return
        setItems(data)
        setServiceCount(data.length)
        const allVisible: Record<number, boolean> = {}
        data.forEach(item => {
          allVisible[item.id] = true
        })
        setVisibleChords(allVisible)
      } catch (err: unknown) {
        if (!active) return
        console.error('Error fetching service list:', err)
        setError(getErrorMessage(err, 'No se pudo cargar el listado de servicio.'))
      } finally {
        if (active) setLoading(false)
      }
    }
    void init()
    return () => {
      active = false
    }
  }, [loadServiceList, setServiceCount])

  const validItems = useMemo(
    () => items.filter((item): item is ServiceListItem & { Canciones: Song } => Boolean(item.Canciones)),
    [items]
  )

  const alabanzaCount = useMemo(
    () => validItems.filter(i => i.Canciones.type === 'Alabanza').length,
    [validItems]
  )
  const adoracionCount = validItems.length - alabanzaCount

  const allExpanded = useMemo(
    () => validItems.length > 0 && validItems.every(i => visibleChords[i.id]),
    [validItems, visibleChords]
  )

  const toggleAllChords = () => {
    const nextState = !allExpanded
    const map: Record<number, boolean> = {}
    validItems.forEach(i => {
      map[i.id] = nextState
    })
    setVisibleChords(map)
  }

  const toggleChords = (itemId: number) => {
    setVisibleChords(prev => ({
      ...prev,
      [itemId]: !prev[itemId],
    }))
  }

  const handleOpenPrintAll = () => {
    if (validItems.length === 0) return
    setPrintTitle('Listado de Servicio')
    setPrintEntries(
      validItems.map((item, idx) => ({
        key: `service-${item.id}`,
        position: idx + 1,
        song: item.Canciones,
      }))
    )
  }

  const handleOpenPrintSingle = (song: Song, position: number) => {
    setPrintTitle(song.name)
    setPrintEntries([
      {
        key: `single-${song.id}`,
        position,
        song,
      },
    ])
  }

  const handleCopySetlist = async () => {
    if (validItems.length === 0) return
    const summary = [
      '🎵 Listado de Servicio — HCC',
      '',
      ...validItems.map(
        (item, idx) =>
          `${idx + 1}. ${item.Canciones.name} — ${item.Canciones.author} (${item.Canciones.type})`
      ),
    ].join('\n')

    try {
      await navigator.clipboard.writeText(summary)
      showToast('Listado copiado al portapapeles', 'success')
    } catch {
      showToast('No se pudo copiar al portapapeles', 'error')
    }
  }

  const handleRemoveItem = async (itemId: number) => {
    if (!window.confirm('¿Deseas quitar esta canción del listado de servicio?')) return

    try {
      setUpdatingId(itemId)
      const { error: deleteError } = await supabase
        .from('ListadoDeServicio')
        .delete()
        .eq('id', itemId)

      if (deleteError) throw deleteError

      const remaining = items.filter(item => item.id !== itemId)
      const updates = remaining.map((item, idx) => ({
        id: item.id,
        cancion_id: item.cancion_id,
        posicion_id: idx + 1,
      }))

      if (updates.length > 0) {
        const { error: resequenceError } = await supabase
          .from('ListadoDeServicio')
          .upsert(updates)
        if (resequenceError) throw resequenceError
      }

      await refreshList()
      showToast('Canción quitada del listado', 'info')
    } catch (err: unknown) {
      console.error('Error removing item:', err)
      showToast(getErrorMessage(err, 'Error al quitar la canción de la lista.'), 'error')
    } finally {
      setUpdatingId(null)
    }
  }

  const handleClearList = async () => {
    if (
      !window.confirm(
        '¿Estás seguro de vaciar todo el listado de servicio? Esta acción no se puede deshacer.'
      )
    ) {
      return
    }

    try {
      setLoading(true)
      const { error: clearError } = await supabase
        .from('ListadoDeServicio')
        .delete()
        .neq('id', 0)

      if (clearError) throw clearError
      setItems([])
      setServiceCount(0)
      showToast('Listado de servicio vaciado', 'info')
    } catch (err: unknown) {
      console.error('Error clearing list:', err)
      showToast(getErrorMessage(err, 'Error al vaciar la lista.'), 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleMove = async (validIndex: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? validIndex - 1 : validIndex + 1
    if (targetIndex < 0 || targetIndex >= validItems.length) return

    const reordered = [...validItems]
    const [moved] = reordered.splice(validIndex, 1)
    reordered.splice(targetIndex, 0, moved)

    // Normalize contiguous 1..N positions so duplicates can never break reordering
    const normalized = reordered.map((item, idx) => ({
      ...item,
      posicion_id: idx + 1,
    }))
    setItems(normalized)

    try {
      const updates = normalized.map(item => ({
        id: item.id,
        cancion_id: item.cancion_id,
        posicion_id: item.posicion_id,
      }))
      const { error: upsertError } = await supabase
        .from('ListadoDeServicio')
        .upsert(updates)

      if (upsertError) throw upsertError
    } catch (err: unknown) {
      console.error('Error reordering items:', err)
      showToast('Error al guardar el nuevo orden', 'error')
      await refreshList()
    }
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Header & Action Bar */}
      <div className="bg-white dark:bg-gray-900 p-4 sm:p-6 rounded-3xl border border-gray-200 dark:border-gray-800 shadow-sm transition-colors duration-300 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-white m-0">
                Listado de Servicio
              </h2>
              {validItems.length > 0 && (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300">
                  {validItems.length} {validItems.length === 1 ? 'canto' : 'cantos'}
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1 mb-0">
              {validItems.length > 0
                ? `${alabanzaCount} Alabanza · ${adoracionCount} Adoración — Reordena, presenta o imprime todo el servicio en hojas tamaño carta.`
                : 'Prepara y reordena el orden de los cantos para el domingo.'}
            </p>
          </div>

          {validItems.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {/* PRIMARY PRINT SERVICE LIST BUTTON */}
              <button
                type="button"
                onClick={handleOpenPrintAll}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold shadow-md shadow-blue-600/25 transition-all"
              >
                <Printer className="w-4 h-4" />
                <span>Imprimir listado</span>
              </button>

              <button
                type="button"
                onClick={() => setFullscreenIndex(0)}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-950/70 text-xs sm:text-sm font-semibold transition-all"
              >
                <Maximize2 className="w-4 h-4" />
                <span>Presentar</span>
              </button>

              <button
                type="button"
                onClick={toggleAllChords}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 text-xs font-semibold transition-all"
                title={allExpanded ? 'Ocultar todos los acordes' : 'Mostrar todos los acordes'}
              >
                <ChevronsUpDown className="w-4 h-4" />
                <span className="hidden sm:inline">{allExpanded ? 'Contraer' : 'Expandir'}</span>
              </button>

              <button
                type="button"
                onClick={handleCopySetlist}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 text-xs font-semibold transition-all"
                title="Copiar resumen del listado"
              >
                <Copy className="w-4 h-4" />
                <span className="hidden sm:inline">Copiar</span>
              </button>

              <button
                type="button"
                onClick={handleClearList}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 border border-red-200 dark:border-red-900/60 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 text-xs font-semibold rounded-xl transition-all"
                title="Vaciar todo el listado"
              >
                <Trash2 className="w-4 h-4" />
                <span className="hidden sm:inline">Vaciar</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* List Content */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-3xl">
          <Loader2 className="w-9 h-9 text-blue-600 dark:text-blue-400 animate-spin" />
          <p className="text-sm text-gray-500 dark:text-gray-400">Cargando lista de servicio...</p>
        </div>
      ) : error ? (
        <div className="bg-white dark:bg-gray-900 border border-red-200 dark:border-red-900/50 rounded-3xl p-8 sm:p-12 text-center space-y-4">
          <AlertCircle className="w-11 h-11 text-red-500 mx-auto" />
          <div>
            <h3 className="text-lg font-bold text-gray-900 dark:text-white m-0">
              Error al cargar el listado
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{error}</p>
          </div>
          <button
            type="button"
            onClick={refreshList}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-all"
          >
            <RefreshCw className="w-4 h-4" />
            Reintentar
          </button>
        </div>
      ) : validItems.length > 0 ? (
        <div className="space-y-4">
          {validItems.map((item, index) => {
            const song = item.Canciones
            const isChordsOpen = !!visibleChords[item.id]

            return (
              <div
                key={item.id}
                className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-3xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-300 p-4 sm:p-6"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3.5">
                  {/* Song Info */}
                  <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                    <span className="flex items-center justify-center w-9 h-9 rounded-2xl bg-blue-100 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300 font-extrabold text-sm shrink-0 tabular-nums">
                      {index + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3
                          onClick={() => onNavigate(`#/view-song/${song.id}`)}
                          className="text-base sm:text-lg font-bold text-gray-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer m-0 transition-colors truncate"
                        >
                          {song.name}
                        </h3>
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            song.type === 'Alabanza'
                              ? 'bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-400 border border-orange-200 dark:border-orange-900/60'
                              : 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-900/60'
                          }`}
                        >
                          {song.type}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 mb-0 truncate">
                        {song.author}
                      </p>
                    </div>
                  </div>

                  {/* Action Controls */}
                  <div className="flex flex-wrap items-center gap-2 justify-end">
                    {/* Move Controls */}
                    <div className="flex items-center bg-gray-100 dark:bg-gray-800 p-1 rounded-xl border border-gray-200 dark:border-gray-700">
                      <button
                        type="button"
                        disabled={index === 0}
                        onClick={() => handleMove(index, 'up')}
                        className="p-1.5 rounded-lg text-gray-600 dark:text-gray-400 hover:bg-white dark:hover:bg-gray-700 hover:text-blue-600 dark:hover:text-blue-400 disabled:opacity-30 transition-all"
                        title="Subir de posición"
                        aria-label="Subir de posición"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={index === validItems.length - 1}
                        onClick={() => handleMove(index, 'down')}
                        className="p-1.5 rounded-lg text-gray-600 dark:text-gray-400 hover:bg-white dark:hover:bg-gray-700 hover:text-blue-600 dark:hover:text-blue-400 disabled:opacity-30 transition-all"
                        title="Bajar de posición"
                        aria-label="Bajar de posición"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Toggle View Chords */}
                    <button
                      type="button"
                      onClick={() => toggleChords(item.id)}
                      className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl transition-all ${
                        isChordsOpen
                          ? 'bg-blue-100 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300'
                          : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                      }`}
                    >
                      {isChordsOpen ? (
                        <>
                          <EyeOff className="w-3.5 h-3.5" />
                          <span>Ocultar</span>
                        </>
                      ) : (
                        <>
                          <Eye className="w-3.5 h-3.5" />
                          <span>Acordes</span>
                        </>
                      )}
                    </button>

                    {/* Fullscreen */}
                    <button
                      type="button"
                      onClick={() => setFullscreenIndex(index)}
                      className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-blue-100 dark:hover:bg-blue-950/40 hover:text-blue-700 dark:hover:text-blue-300 transition-all"
                      title="Presentar en pantalla completa"
                    >
                      <Maximize2 className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Presentar</span>
                    </button>

                    {/* Print individual song */}
                    <button
                      type="button"
                      onClick={() => handleOpenPrintSingle(song, index + 1)}
                      className="p-2 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-blue-100 dark:hover:bg-blue-950/40 hover:text-blue-700 dark:hover:text-blue-300 transition-all"
                      title="Imprimir solo esta canción"
                      aria-label="Imprimir solo esta canción"
                    >
                      <Printer className="w-4 h-4" />
                    </button>

                    {/* Remove from list */}
                    <button
                      type="button"
                      disabled={updatingId === item.id}
                      onClick={() => handleRemoveItem(item.id)}
                      className="p-2 rounded-xl bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-950/60 disabled:opacity-50 transition-colors"
                      title="Quitar de la lista"
                      aria-label="Quitar de la lista"
                    >
                      {updatingId === item.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Trash2 className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Inline Chords View */}
                {isChordsOpen && (
                  <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-800">
                    <ChordsViewer chordsText={song.chords} />
                  </div>
                )}
              </div>
            )
          })}
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-3xl p-10 sm:p-12 text-center shadow-sm transition-colors duration-300">
          <AlertCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-gray-900 dark:text-white m-0">
            El listado está vacío
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 max-w-sm mx-auto mt-2">
            Añade canciones a la lista del servicio desde el inicio para organizar, presentar e imprimir el repertorio.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('#/')}
            className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-lg shadow-blue-500/25 transition-all"
          >
            <Music className="w-4 h-4" />
            Explorar canciones
          </button>
        </div>
      )}

      {/* Fullscreen Presentation Modal */}
      {fullscreenIndex !== null && validItems.length > 0 && (
        <FullscreenSongModal
          items={validItems.map(i => ({ key: String(i.id), song: i.Canciones }))}
          currentIndex={fullscreenIndex}
          onNavigate={setFullscreenIndex}
          onClose={() => setFullscreenIndex(null)}
        />
      )}

      {/* US Letter Smart Print Preview Modal */}
      {printEntries && (
        <ServicePrintModal
          entries={printEntries}
          title={printTitle}
          onClose={() => setPrintEntries(null)}
        />
      )}
    </div>
  )
}
