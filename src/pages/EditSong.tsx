import React, { useEffect, useState, useRef } from 'react'
import { supabase } from '../lib/supabaseClient'
import {
  ArrowLeft,
  Save,
  Music,
  User,
  PlusCircle,
  Check,
  Loader2,
  UserPlus,
  ListMusic,
  Eye,
  Edit3,
} from 'lucide-react'
import { ChordsViewer } from '../components/ChordsViewer'
import { useAppFeedback } from '../context/appFeedbackStore'
import { getErrorMessage } from '../utils/helpers'

interface EditSongProps {
  songId: string
  onNavigate: (route: string) => void
}

export const EditSong: React.FC<EditSongProps> = ({ songId, onNavigate }) => {
  const { showToast } = useAppFeedback()
  const [name, setName] = useState('')
  const [author, setAuthor] = useState('')
  const [chords, setChords] = useState('')
  const [addedBy, setAddedBy] = useState('')
  const [type, setType] = useState<'Alabanza' | 'Adoración'>('Alabanza')
  const [verified, setVerified] = useState(false)
  const [showPreview, setShowPreview] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const redirectTimerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current !== null) {
        window.clearTimeout(redirectTimerRef.current)
      }
    }
  }, [])

  useEffect(() => {
    let active = true
    const fetchSong = async () => {
      try {
        setLoading(true)
        setLoadError(null)
        const { data, error: fetchError } = await supabase
          .from('Canciones')
          .select('*')
          .eq('id', songId)
          .single()

        if (!active) return
        if (fetchError) throw fetchError

        if (data) {
          setName(data.name)
          setAuthor(data.author)
          setChords(data.chords)
          setAddedBy(data.added_by)
          setType(data.type)
        }
      } catch (err: unknown) {
        if (!active) return
        console.error('Error fetching song for edit:', err)
        setLoadError(getErrorMessage(err, 'No se pudo encontrar la canción solicitada.'))
      } finally {
        if (active) setLoading(false)
      }
    }

    if (songId) {
      void fetchSong()
    }
    return () => {
      active = false
    }
  }, [songId])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!verified) {
      setError('Debes marcar la casilla de "Confirmar cambios" para poder actualizar la canción.')
      return
    }

    if (!name.trim() || !author.trim() || !chords.trim()) {
      setError('Todos los campos son obligatorios.')
      return
    }

    try {
      setSubmitting(true)
      setError(null)

      const { error: updateError } = await supabase
        .from('Canciones')
        .update({
          name: name.trim(),
          author: author.trim(),
          chords: chords.trimEnd(),
          type,
        })
        .eq('id', songId)

      if (updateError) throw updateError

      setSuccess(true)
      showToast('Canción actualizada correctamente', 'success')
      redirectTimerRef.current = window.setTimeout(() => {
        onNavigate(`#/view-song/${songId}`)
      }, 1000)
    } catch (err: unknown) {
      console.error('Error updating song:', err)
      setError(getErrorMessage(err, 'Error al actualizar la canción en la base de datos.'))
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3">
        <Loader2 className="w-10 h-10 text-blue-600 dark:text-blue-400 animate-spin" />
        <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">
          Cargando datos de la canción...
        </p>
      </div>
    )
  }

  if (loadError) {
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
          {loadError}
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto space-y-5 sm:space-y-6">
      {/* Header Panel */}
      <div className="flex items-center justify-between gap-3 bg-white dark:bg-gray-900 p-4 sm:p-6 rounded-3xl border border-gray-200 dark:border-gray-800 shadow-sm transition-colors duration-300">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => onNavigate(`#/view-song/${songId}`)}
            className="p-2.5 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 transition-all shrink-0"
            title="Volver"
            aria-label="Volver a la canción"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white m-0 truncate">
              Editar Canción
            </h2>
            <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5 mb-0">
              Modifica los acordes y detalles de la canción seleccionada.
            </p>
          </div>
        </div>
      </div>

      {/* Main Form Card */}
      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-3xl overflow-hidden shadow-sm p-4 sm:p-8 transition-colors duration-300">
        {error && (
          <div className="mb-6 p-4 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/60 rounded-2xl text-red-700 dark:text-red-400 text-sm">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-6 p-4 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 rounded-2xl text-emerald-700 dark:text-emerald-400 text-sm flex items-center gap-2">
            <Check className="w-5 h-5 shrink-0" />
            <span>¡Canción actualizada correctamente! Redirigiendo a la vista...</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {/* Name Input */}
            <div className="space-y-2">
              <label
                htmlFor="edit-song-name"
                className="text-sm font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-1.5"
              >
                <Music className="w-4 h-4 text-blue-500" />
                Nombre de la Canción
              </label>
              <input
                id="edit-song-name"
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Ej: Cuán Grande es Él"
                required
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-800 text-gray-950 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm transition-all"
              />
            </div>

            {/* Author Input */}
            <div className="space-y-2">
              <label
                htmlFor="edit-song-author"
                className="text-sm font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-1.5"
              >
                <User className="w-4 h-4 text-blue-500" />
                Autor
              </label>
              <input
                id="edit-song-author"
                type="text"
                value={author}
                onChange={e => setAuthor(e.target.value)}
                placeholder="Ej: En Espíritu y en Verdad"
                required
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-800 text-gray-950 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm transition-all"
              />
            </div>
          </div>

          {/* Chords Textarea with Live Preview Toggle */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <label
                htmlFor="edit-song-chords"
                className="text-sm font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-1.5"
              >
                <PlusCircle className="w-4 h-4 text-blue-500" />
                Letra con Acordes
              </label>

              <div className="inline-flex rounded-xl bg-gray-100 dark:bg-gray-800 p-1 text-xs">
                <button
                  type="button"
                  onClick={() => setShowPreview(false)}
                  className={`flex items-center gap-1 px-3 py-1 rounded-lg font-semibold transition-all ${
                    !showPreview
                      ? 'bg-white dark:bg-gray-700 text-blue-600 dark:text-blue-300 shadow-sm'
                      : 'text-gray-600 dark:text-gray-400'
                  }`}
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Editar
                </button>
                <button
                  type="button"
                  onClick={() => setShowPreview(true)}
                  className={`flex items-center gap-1 px-3 py-1 rounded-lg font-semibold transition-all ${
                    showPreview
                      ? 'bg-white dark:bg-gray-700 text-blue-600 dark:text-blue-300 shadow-sm'
                      : 'text-gray-600 dark:text-gray-400'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  Vista previa
                </button>
              </div>
            </div>

            {showPreview ? (
              <ChordsViewer chordsText={chords} />
            ) : (
              <textarea
                id="edit-song-chords"
                value={chords}
                onChange={e => setChords(e.target.value)}
                placeholder={'Ej:\n[Coro]\nC              G\nCuán grande es Él,\nAm             F\nCuán grande es Él.'}
                required
                rows={12}
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-800 text-gray-950 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm font-mono transition-all leading-relaxed whitespace-pre overflow-x-auto"
              />
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {/* Added By Input (Disabled) */}
            <div className="space-y-2">
              <label
                htmlFor="edit-song-by"
                className="text-sm font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-1.5"
              >
                <UserPlus className="w-4 h-4 text-blue-500" />
                Agregada por (No editable)
              </label>
              <input
                id="edit-song-by"
                type="text"
                value={addedBy}
                disabled
                className="w-full px-4 py-3 border border-gray-200 dark:border-gray-800 rounded-xl bg-gray-100 dark:bg-gray-800/40 text-gray-500 dark:text-gray-400 text-sm cursor-not-allowed"
              />
            </div>

            {/* Type Select */}
            <div className="space-y-2">
              <label
                htmlFor="edit-song-type"
                className="text-sm font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-1.5"
              >
                <ListMusic className="w-4 h-4 text-blue-500" />
                Tipo de Canto
              </label>
              <select
                id="edit-song-type"
                value={type}
                onChange={e => setType(e.target.value as 'Alabanza' | 'Adoración')}
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-800 text-gray-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm transition-all"
              >
                <option value="Alabanza">Alabanza</option>
                <option value="Adoración">Adoración</option>
              </select>
            </div>
          </div>

          {/* Verification Checkbox */}
          <div className="flex items-start gap-3 p-4 bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/70 dark:border-amber-900/50 rounded-2xl">
            <input
              type="checkbox"
              id="verified"
              checked={verified}
              onChange={e => setVerified(e.target.checked)}
              className="mt-0.5 w-5 h-5 rounded-md text-amber-600 focus:ring-amber-500 border-gray-300 dark:border-gray-700 cursor-pointer shrink-0"
            />
            <label
              htmlFor="verified"
              className="text-xs sm:text-sm font-medium text-gray-700 dark:text-gray-300 cursor-pointer select-none"
            >
              Confirmar cambios realizados en la letra o en los acordes de la canción.
            </label>
          </div>

          {/* Form Actions */}
          <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-800">
            <button
              type="button"
              onClick={() => onNavigate(`#/view-song/${songId}`)}
              className="w-full sm:w-auto px-6 py-2.5 border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl text-sm font-semibold transition-all text-center"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting || success}
              className="w-full sm:w-auto px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-bold flex items-center justify-center gap-2 shadow-lg shadow-blue-500/25 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? (
                <span>Guardando...</span>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>Actualizar Canción</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
