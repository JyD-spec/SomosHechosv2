import React, { useEffect, useState, useMemo } from 'react'
import { supabase } from '../lib/supabaseClient'
import type { Song } from '../types'
import { ChordsViewer } from '../components/ChordsViewer'
import { FullscreenSongModal } from '../components/FullscreenSongModal'
import { ServicePrintModal } from '../components/ServicePrintModal'
import {
  usePersonalization,
  MIN_FONT_SIZE,
  MAX_FONT_SIZE,
  MIN_TRANSPOSE,
  MAX_TRANSPOSE,
} from '../context/personalizationStore'
import { useAppFeedback } from '../context/appFeedbackStore'
import { detectFirstChord, transposeChord, transposeText } from '../utils/transposer'
import { getErrorMessage } from '../utils/helpers'
import {
  ArrowLeft,
  Edit,
  Music,
  User,
  Loader2,
  Plus,
  Check,
  Maximize2,
  Printer,
  Copy,
  Trash2,
  Minus,
  RotateCcw,
  Columns2,
} from 'lucide-react'
import confetti from 'canvas-confetti'

interface ViewSongProps {
  songId: string
  onNavigate: (route: string) => void
}

export const ViewSong: React.FC<ViewSongProps> = ({ songId, onNavigate }) => {
  const { fontSize, setFontSize, transpose, setTranspose } = usePersonalization()
  const { showToast, refreshServiceCount } = useAppFeedback()

  const [song, setSong] = useState<Song | null>(null)
  const [serviceEntryId, setServiceEntryId] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [togglingService, setTogglingService] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [showFullscreen, setShowFullscreen] = useState(false)
  const [showPrint, setShowPrint] = useState(false)
  const [twoColumns, setTwoColumns] = useState(false)

  useEffect(() => {
    let active = true
    const fetchSongAndStatus = async () => {
      try {
        setLoading(true)
        setError(null)
        const [songRes, serviceRes] = await Promise.all([
          supabase.from('Canciones').select('*').eq('id', songId).single(),
          supabase
            .from('ListadoDeServicio')
            .select('id')
            .eq('cancion_id', songId)
            .maybeSingle(),
        ])

        if (!active) return
        if (songRes.error) throw songRes.error
        setSong(songRes.data as Song)
        setServiceEntryId(serviceRes.data?.id ?? null)
      } catch (err: unknown) {
        if (!active) return
        console.error('Error fetching song:', err)
        setError(getErrorMessage(err, 'Error al obtener la canción.'))
      } finally {
        if (active) setLoading(false)
      }
    }

    if (songId) {
      void fetchSongAndStatus()
    }
    return () => {
      active = false
    }
  }, [songId])

  const originalFirstChord = useMemo(
    () => (song ? detectFirstChord(song.chords) : null),
    [song]
  )
  const currentFirstChord = useMemo(
    () => (originalFirstChord ? transposeChord(originalFirstChord, transpose) : null),
    [originalFirstChord, transpose]
  )

  const handleToggleService = async () => {
    if (!song || togglingService) return
    try {
      setTogglingService(true)
      if (serviceEntryId !== null) {
        const { error: deleteError } = await supabase
          .from('ListadoDeServicio')
          .delete()
          .eq('id', serviceEntryId)
        if (deleteError) throw deleteError

        setServiceEntryId(null)
        await refreshServiceCount()
        showToast('Canción quitada del listado de servicio', 'info')
      } else {
        const { data: existingRows } = await supabase
          .from('ListadoDeServicio')
          .select('posicion_id')
        const maxPos = (existingRows || []).reduce(
          (max, r: { posicion_id?: number }) => Math.max(max, r.posicion_id || 0),
          0
        )

        const { data: inserted, error: insertError } = await supabase
          .from('ListadoDeServicio')
          .insert([{ cancion_id: song.id, posicion_id: maxPos + 1 }])
          .select('id')
          .single()

        if (insertError) throw insertError
        setServiceEntryId(inserted.id)
        await refreshServiceCount()
        confetti({ particleCount: 50, spread: 50, origin: { y: 0.75 } })
        showToast('Agregada al listado de servicio', 'success')
      }
    } catch (err: unknown) {
      console.error('Error updating service list:', err)
      showToast(getErrorMessage(err, 'No se pudo actualizar el listado.'), 'error')
    } finally {
      setTogglingService(false)
    }
  }

  const handleCopyChords = async () => {
    if (!song) return
    const transposed = transposeText(song.chords, transpose)
    const payload = `${song.name} — ${song.author}\n\n${transposed}`
    try {
      await navigator.clipboard.writeText(payload)
      showToast('Acordes copiados al portapapeles', 'success')
    } catch {
      showToast('No se pudieron copiar los acordes', 'error')
    }
  }

  const handleDelete = async () => {
    if (!song || deleting) return
    if (
      !window.confirm(
        `¿Seguro que deseas eliminar "${song.name}" por completo? Esta acción no se puede deshacer.`
      )
    ) {
      return
    }

    try {
      setDeleting(true)
      await supabase.from('ListadoDeServicio').delete().eq('cancion_id', song.id)
      const { error: deleteError } = await supabase.from('Canciones').delete().eq('id', song.id)
      if (deleteError) throw deleteError

      await refreshServiceCount()
      showToast(`"${song.name}" eliminada`, 'info')
      onNavigate('#/')
    } catch (err: unknown) {
      console.error('Error deleting song:', err)
      showToast(getErrorMessage(err, 'Error al eliminar la canción.'), 'error')
      setDeleting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3">
        <Loader2 className="w-10 h-10 text-blue-600 dark:text-blue-400 animate-spin" />
        <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">Cargando canción...</p>
      </div>
    )
  }

  if (error || !song) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <button
          type="button"
          onClick={() => onNavigate('#/')}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all font-semibold text-sm shadow-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Volver al inicio</span>
        </button>
        <div className="p-8 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/50 rounded-3xl text-red-700 dark:text-red-400 text-center shadow-sm">
          {error || 'Canción no encontrada'}
        </div>
      </div>
    )
  }

  const inService = serviceEntryId !== null

  return (
    <div className="max-w-5xl mx-auto space-y-5 sm:space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 bg-white dark:bg-gray-900 p-3.5 sm:p-5 rounded-3xl border border-gray-200 dark:border-gray-800 shadow-sm transition-colors duration-300">
        <button
          type="button"
          onClick={() => onNavigate('#/')}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 transition-all font-semibold text-xs sm:text-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Volver</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={togglingService}
            onClick={handleToggleService}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
              inService
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm'
                : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-950/70'
            }`}
          >
            {togglingService ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : inService ? (
              <Check className="w-4 h-4" />
            ) : (
              <Plus className="w-4 h-4" />
            )}
            <span>{inService ? 'En listado' : 'Al servicio'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowPrint(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold shadow-sm transition-all"
            title="Imprimir en tamaño carta"
          >
            <Printer className="w-4 h-4" />
            <span className="hidden sm:inline">Imprimir</span>
          </button>

          <button
            type="button"
            onClick={() => setShowFullscreen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-blue-100 dark:hover:bg-blue-950/50 hover:text-blue-700 dark:hover:text-blue-300 text-xs sm:text-sm font-semibold transition-all"
            title="Presentar en pantalla completa"
          >
            <Maximize2 className="w-4 h-4" />
            <span className="hidden md:inline">Presentar</span>
          </button>

          <button
            type="button"
            onClick={handleCopyChords}
            className="p-2 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 transition-all"
            title="Copiar acordes"
            aria-label="Copiar acordes"
          >
            <Copy className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate(`#/edit-song/${song.id}`)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white transition-all font-bold text-xs sm:text-sm shadow-sm"
          >
            <Edit className="w-4 h-4" />
            <span className="hidden sm:inline">Editar</span>
          </button>

          <button
            type="button"
            disabled={deleting}
            onClick={handleDelete}
            className="p-2 rounded-xl bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-950/60 disabled:opacity-50 transition-colors"
            title="Eliminar canción"
            aria-label="Eliminar canción"
          >
            {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Main Details Panel */}
      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-3xl shadow-sm overflow-hidden p-4 sm:p-8 space-y-5 sm:space-y-6 transition-colors duration-300">
        {/* Title, Category & Author */}
        <div className="space-y-3 border-b border-gray-200 dark:border-gray-800 pb-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight m-0 text-gray-950 dark:text-white">
              {song.name}
            </h1>
            <span
              className={`self-start sm:self-auto inline-flex items-center px-3 py-1 rounded-full text-xs font-bold ${
                song.type === 'Alabanza'
                  ? 'bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-400 border border-orange-200 dark:border-orange-900/60'
                  : 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-900/60'
              }`}
            >
              {song.type}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs sm:text-sm text-gray-500 dark:text-gray-400">
            <span className="flex items-center gap-1.5">
              <User className="w-4 h-4 text-blue-500 shrink-0" />
              <span>
                Autor:{' '}
                <strong className="text-gray-800 dark:text-gray-200 font-semibold">
                  {song.author}
                </strong>
              </span>
            </span>
            <span className="hidden sm:inline text-gray-300 dark:text-gray-700">•</span>
            <span className="flex items-center gap-1.5">
              <Music className="w-4 h-4 text-blue-500 shrink-0" />
              <span>
                Agregada por:{' '}
                <strong className="text-gray-800 dark:text-gray-200 font-semibold">
                  {song.added_by}
                </strong>
              </span>
            </span>
          </div>
        </div>

        {/* Inline Musical Quick Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-base sm:text-lg font-bold text-gray-800 dark:text-gray-200 m-0">
              Acordes
            </h2>
            {originalFirstChord && currentFirstChord && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900/60">
                {transpose === 0
                  ? `Base: ${originalFirstChord}`
                  : `${originalFirstChord} → ${currentFirstChord}`}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            {/* Quick Transpose */}
            <div className="flex items-center gap-1 bg-gray-100 dark:bg-gray-800 p-1 rounded-xl border border-gray-200 dark:border-gray-700">
              <button
                type="button"
                disabled={transpose <= MIN_TRANSPOSE}
                onClick={() => setTranspose(transpose - 1)}
                className="p-1.5 rounded-lg hover:bg-white dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 disabled:opacity-35 transition-colors"
                aria-label="Bajar medio tono"
                title="Bajar semitono"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span
                className={`px-2 font-mono font-bold tabular-nums ${
                  transpose === 0
                    ? 'text-gray-600 dark:text-gray-400'
                    : 'text-amber-600 dark:text-amber-400'
                }`}
              >
                {transpose > 0 ? `+${transpose}` : transpose}
              </span>
              <button
                type="button"
                disabled={transpose >= MAX_TRANSPOSE}
                onClick={() => setTranspose(transpose + 1)}
                className="p-1.5 rounded-lg hover:bg-white dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 disabled:opacity-35 transition-colors"
                aria-label="Subir medio tono"
                title="Subir semitono"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
              {transpose !== 0 && (
                <button
                  type="button"
                  onClick={() => setTranspose(0)}
                  className="p-1.5 rounded-lg hover:bg-white dark:hover:bg-gray-700 text-gray-500 dark:text-gray-400 transition-colors"
                  title="Tono original"
                  aria-label="Restablecer tono original"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Quick Font Size */}
            <div className="flex items-center gap-1 bg-gray-100 dark:bg-gray-800 p-1 rounded-xl border border-gray-200 dark:border-gray-700">
              <button
                type="button"
                disabled={fontSize <= MIN_FONT_SIZE}
                onClick={() => setFontSize(fontSize - 1)}
                className="px-2 py-1 rounded-lg hover:bg-white dark:hover:bg-gray-700 font-bold text-gray-700 dark:text-gray-300 disabled:opacity-35 transition-colors"
                title="Reducir tamaño"
              >
                A-
              </button>
              <span className="px-1 font-mono text-gray-500 dark:text-gray-400 tabular-nums">
                {fontSize}
              </span>
              <button
                type="button"
                disabled={fontSize >= MAX_FONT_SIZE}
                onClick={() => setFontSize(fontSize + 1)}
                className="px-2 py-1 rounded-lg hover:bg-white dark:hover:bg-gray-700 font-bold text-gray-700 dark:text-gray-300 disabled:opacity-35 transition-colors"
                title="Aumentar tamaño"
              >
                A+
              </button>
            </div>

            {/* Desktop 2-column reading toggle */}
            <button
              type="button"
              onClick={() => setTwoColumns(prev => !prev)}
              className={`hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border font-semibold transition-colors ${
                twoColumns
                  ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                  : 'border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'
              }`}
              title="Alternar vista en 2 columnas"
            >
              <Columns2 className="w-3.5 h-3.5" />
              <span>2 col</span>
            </button>
          </div>
        </div>

        {/* Chords rendering */}
        <ChordsViewer chordsText={song.chords} twoColumns={twoColumns} />
      </div>

      {/* Fullscreen Modal */}
      {showFullscreen && (
        <FullscreenSongModal
          items={[{ key: String(song.id), song }]}
          currentIndex={0}
          onNavigate={() => {}}
          onClose={() => setShowFullscreen(false)}
        />
      )}

      {/* Print Modal */}
      {showPrint && (
        <ServicePrintModal
          entries={[{ key: `view-${song.id}`, song }]}
          title={song.name}
          onClose={() => setShowPrint(false)}
        />
      )}
    </div>
  )
}
