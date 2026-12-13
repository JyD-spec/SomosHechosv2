import React, { useState, useRef, useEffect } from 'react'
import { supabase } from '../lib/supabaseClient'
import {
  ArrowLeft,
  Save,
  Music,
  User,
  PlusCircle,
  Check,
  UserPlus,
  ListMusic,
  Eye,
  Edit3,
} from 'lucide-react'
import { ChordsViewer } from '../components/ChordsViewer'
import { useAppFeedback } from '../context/appFeedbackStore'
import { getErrorMessage } from '../utils/helpers'

interface AddSongProps {
  onNavigate: (route: string) => void
}

export const AddSong: React.FC<AddSongProps> = ({ onNavigate }) => {
  const { showToast, refreshServiceCount } = useAppFeedback()
  const [name, setName] = useState('')
  const [author, setAuthor] = useState('')
  const [chords, setChords] = useState('')
  const [addedBy, setAddedBy] = useState('')
  const [type, setType] = useState<'Alabanza' | 'Adoración'>('Alabanza')
  const [verified, setVerified] = useState(false)
  const [addToService, setAddToService] = useState(false)
  const [showPreview, setShowPreview] = useState(false)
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!verified) {
      setError('Debes marcar la casilla de verificación para poder guardar la canción.')
      return
    }

    if (!name.trim() || !author.trim() || !chords.trim() || !addedBy.trim()) {
      setError('Todos los campos son obligatorios.')
      return
    }

    try {
      setSubmitting(true)
      setError(null)

      const { data: insertedSong, error: insertError } = await supabase
        .from('Canciones')
        .insert([
          {
            name: name.trim(),
            author: author.trim(),
            chords: chords.trimEnd(),
            added_by: addedBy.trim(),
            type,
          },
        ])
        .select('id')
        .single()

      if (insertError) throw insertError

      if (addToService && insertedSong?.id) {
        const { data: existingRows } = await supabase
          .from('ListadoDeServicio')
          .select('posicion_id')
        const maxPos = (existingRows || []).reduce(
          (max, r: { posicion_id?: number }) => Math.max(max, r.posicion_id || 0),
          0
        )
        await supabase
          .from('ListadoDeServicio')
          .insert([{ cancion_id: insertedSong.id, posicion_id: maxPos + 1 }])
        await refreshServiceCount()
      }

      setSuccess(true)
      showToast(
        addToService
          ? 'Canción guardada y agregada al listado'
          : 'Canción guardada correctamente',
        'success'
      )

      redirectTimerRef.current = window.setTimeout(() => {
        onNavigate(insertedSong?.id ? `#/view-song/${insertedSong.id}` : '#/')
      }, 1000)
    } catch (err: unknown) {
      console.error('Error saving song:', err)
      setError(getErrorMessage(err, 'Error al guardar la canción en la base de datos.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-5 sm:space-y-6">
      {/* Header Panel */}
      <div className="flex items-center justify-between gap-3 bg-white dark:bg-gray-900 p-4 sm:p-6 rounded-3xl border border-gray-200 dark:border-gray-800 shadow-sm transition-colors duration-300">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => onNavigate('#/')}
            className="p-2.5 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 transition-all shrink-0"
            title="Volver"
            aria-label="Volver al inicio"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white m-0 truncate">
              Agregar Acordes Nuevos
            </h2>
            <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5 mb-0">
              Sube una nueva canción al repertorio oficial de la comunidad.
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
            <span>¡Canción guardada correctamente! Abriendo vista de acordes...</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {/* Name Input */}
            <div className="space-y-2">
              <label
                htmlFor="add-song-name"
                className="text-sm font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-1.5"
              >
                <Music className="w-4 h-4 text-blue-500" />
                Nombre de la Canción
              </label>
              <input
                id="add-song-name"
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
                htmlFor="add-song-author"
                className="text-sm font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-1.5"
              >
                <User className="w-4 h-4 text-blue-500" />
                Autor
              </label>
              <input
                id="add-song-author"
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
                htmlFor="add-song-chords"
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
              chords.trim() ? (
                <ChordsViewer chordsText={chords} />
              ) : (
                <div className="p-8 rounded-2xl border border-dashed border-gray-300 dark:border-gray-700 text-center text-sm text-gray-400">
                  Escribe los acordes y la letra en la pestaña &ldquo;Editar&rdquo; para ver la vista previa.
                </div>
              )
            ) : (
              <textarea
                id="add-song-chords"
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
            {/* Added By Input */}
            <div className="space-y-2">
              <label
                htmlFor="add-song-by"
                className="text-sm font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-1.5"
              >
                <UserPlus className="w-4 h-4 text-blue-500" />
                Agregada por
              </label>
              <input
                id="add-song-by"
                type="text"
                value={addedBy}
                onChange={e => setAddedBy(e.target.value)}
                placeholder="Ingresa tu nombre"
                required
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-800 text-gray-950 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm transition-all"
              />
            </div>

            {/* Type Select */}
            <div className="space-y-2">
              <label
                htmlFor="add-song-type"
                className="text-sm font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-1.5"
              >
                <ListMusic className="w-4 h-4 text-blue-500" />
                Tipo de Canto
              </label>
              <select
                id="add-song-type"
                value={type}
                onChange={e => setType(e.target.value as 'Alabanza' | 'Adoración')}
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-800 text-gray-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm transition-all"
              >
                <option value="Alabanza">Alabanza</option>
                <option value="Adoración">Adoración</option>
              </select>
            </div>
          </div>

          {/* Checkboxes */}
          <div className="space-y-3">
            <div className="flex items-start gap-3 p-4 bg-blue-50/70 dark:bg-blue-950/20 border border-blue-200/70 dark:border-blue-900/50 rounded-2xl">
              <input
                type="checkbox"
                id="verified"
                checked={verified}
                onChange={e => setVerified(e.target.checked)}
                className="mt-0.5 w-5 h-5 rounded-md text-blue-600 focus:ring-blue-500 border-gray-300 dark:border-gray-700 cursor-pointer shrink-0"
              />
              <label
                htmlFor="verified"
                className="text-xs sm:text-sm font-medium text-gray-700 dark:text-gray-300 cursor-pointer select-none"
              >
                Confirmo que he revisado la letra y que los acordes corresponden al tono y ritmo correctos.
              </label>
            </div>

            <div className="flex items-start gap-3 p-4 bg-emerald-50/60 dark:bg-emerald-950/15 border border-emerald-200/70 dark:border-emerald-900/50 rounded-2xl">
              <input
                type="checkbox"
                id="add-to-service"
                checked={addToService}
                onChange={e => setAddToService(e.target.checked)}
                className="mt-0.5 w-5 h-5 rounded-md text-emerald-600 focus:ring-emerald-500 border-gray-300 dark:border-gray-700 cursor-pointer shrink-0"
              />
              <label
                htmlFor="add-to-service"
                className="text-xs sm:text-sm font-medium text-gray-700 dark:text-gray-300 cursor-pointer select-none"
              >
                Agregar también directamente al Listado de Servicio actual.
              </label>
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-800">
            <button
              type="button"
              onClick={() => onNavigate('#/')}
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
                  <span>Guardar Canción</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
