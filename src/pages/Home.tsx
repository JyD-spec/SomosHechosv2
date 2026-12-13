import React, { useEffect, useState, useCallback, useMemo } from 'react'
import { supabase } from '../lib/supabaseClient'
import type { Song, ServiceListItem } from '../types'
import {
  Music,
  Plus,
  Check,
  Edit,
  Trash2,
  ChevronRight,
  Loader2,
  Sparkles,
  Filter,
  ListMusic,
  PlusCircle,
  AlertCircle,
  RefreshCw,
  X,
} from 'lucide-react'
import confetti from 'canvas-confetti'
import { useAppFeedback } from '../context/appFeedbackStore'
import { getErrorMessage, normalizeSearchText } from '../utils/helpers'

interface HomeProps {
  searchQuery: string
  setSearchQuery: (query: string) => void
  onNavigate: (route: string) => void
}

export const Home: React.FC<HomeProps> = ({ searchQuery, setSearchQuery, onNavigate }) => {
  const { showToast, setServiceCount } = useAppFeedback()
  const [songs, setSongs] = useState<Song[]>([])
  const [serviceItems, setServiceItems] = useState<ServiceListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const [togglingServiceId, setTogglingServiceId] = useState<number | null>(null)
  const [selectedType, setSelectedType] = useState<'Todos' | 'Alabanza' | 'Adoración'>('Todos')

  const loadRepertoire = useCallback(async () => {
    const [songsRes, serviceRes] = await Promise.all([
      supabase.from('Canciones').select('*').order('name', { ascending: true }),
      supabase.from('ListadoDeServicio').select('*').order('posicion_id', { ascending: true }),
    ])

    if (songsRes.error) throw songsRes.error
    if (serviceRes.error) throw serviceRes.error

    return {
      songs: (songsRes.data || []) as Song[],
      service: (serviceRes.data || []) as ServiceListItem[],
    }
  }, [])

  const retryLoad = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const { songs: songsData, service: serviceData } = await loadRepertoire()
      setSongs(songsData)
      setServiceItems(serviceData)
      setServiceCount(serviceData.length)
    } catch (err: unknown) {
      console.error('Error fetching data:', err)
      setError(getErrorMessage(err, 'No se pudo cargar el repertorio de canciones.'))
    } finally {
      setLoading(false)
    }
  }, [loadRepertoire, setServiceCount])

  useEffect(() => {
    let active = true
    const init = async () => {
      try {
        const { songs: songsData, service: serviceData } = await loadRepertoire()
        if (!active) return
        setSongs(songsData)
        setServiceItems(serviceData)
        setServiceCount(serviceData.length)
      } catch (err: unknown) {
        if (!active) return
        console.error('Error fetching data:', err)
        setError(getErrorMessage(err, 'No se pudo cargar el repertorio de canciones.'))
      } finally {
        if (active) setLoading(false)
      }
    }
    void init()
    return () => {
      active = false
    }
  }, [loadRepertoire, setServiceCount])

  const normalizedQuery = useMemo(() => normalizeSearchText(searchQuery), [searchQuery])

  const filteredSongs = useMemo(() => {
    return songs.filter(song => {
      const matchesSearch =
        !normalizedQuery ||
        normalizeSearchText(song.name).includes(normalizedQuery) ||
        normalizeSearchText(song.author).includes(normalizedQuery)

      const matchesType = selectedType === 'Todos' || song.type === selectedType
      return matchesSearch && matchesType
    })
  }, [songs, normalizedQuery, selectedType])

  const alabanzaTotal = useMemo(() => songs.filter(s => s.type === 'Alabanza').length, [songs])
  const adoracionTotal = songs.length - alabanzaTotal

  const getServiceEntry = (songId: number) =>
    serviceItems.find(item => item.cancion_id === songId)

  const handleToggleService = async (song: Song, e: React.MouseEvent) => {
    e.stopPropagation()
    if (togglingServiceId === song.id) return

    const existing = getServiceEntry(song.id)
    try {
      setTogglingServiceId(song.id)

      if (existing) {
        // Remove from service list
        const { error: deleteError } = await supabase
          .from('ListadoDeServicio')
          .delete()
          .eq('id', existing.id)

        if (deleteError) throw deleteError

        const remaining = serviceItems
          .filter(item => item.id !== existing.id)
          .map((item, idx) => ({
            id: item.id,
            cancion_id: item.cancion_id,
            posicion_id: idx + 1,
          }))

        if (remaining.length > 0) {
          await supabase.from('ListadoDeServicio').upsert(remaining)
        }

        const updated = serviceItems.filter(item => item.id !== existing.id)
        setServiceItems(updated)
        setServiceCount(updated.length)
        showToast(`"${song.name}" quitada del listado`, 'info')
      } else {
        // Add to service list
        const nextPosition =
          serviceItems.reduce((max, item) => Math.max(max, item.posicion_id || 0), 0) + 1

        const { data: inserted, error: insertError } = await supabase
          .from('ListadoDeServicio')
          .insert([{ cancion_id: song.id, posicion_id: nextPosition }])
          .select()

        if (insertError) throw insertError

        confetti({
          particleCount: 55,
          spread: 55,
          origin: { y: 0.8 },
        })

        const updated = [...serviceItems, ...((inserted || []) as ServiceListItem[])]
        setServiceItems(updated)
        setServiceCount(updated.length)
        showToast(`"${song.name}" agregada al listado`, 'success')
      }
    } catch (err: unknown) {
      console.error('Error toggling song in service:', err)
      showToast(getErrorMessage(err, 'No se pudo actualizar el listado de servicio.'), 'error')
    } finally {
      setTogglingServiceId(null)
    }
  }

  const handleDeleteSong = async (song: Song, e: React.MouseEvent) => {
    e.stopPropagation()
    if (
      !window.confirm(
        `¿Seguro que deseas borrar "${song.name}" por completo? Esta acción no se puede deshacer.`
      )
    ) {
      return
    }

    try {
      setDeletingId(song.id)

      await supabase.from('ListadoDeServicio').delete().eq('cancion_id', song.id)

      const { error: deleteError } = await supabase
        .from('Canciones')
        .delete()
        .eq('id', song.id)

      if (deleteError) throw deleteError

      setSongs(prev => prev.filter(s => s.id !== song.id))
      const updatedService = serviceItems.filter(item => item.cancion_id !== song.id)
      setServiceItems(updatedService)
      setServiceCount(updatedService.length)
      showToast(`"${song.name}" eliminada`, 'info')
    } catch (err: unknown) {
      console.error('Error deleting song:', err)
      showToast(getErrorMessage(err, 'Error al eliminar la canción.'), 'error')
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Hero / Header Section */}
      <div className="relative rounded-3xl bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-700 p-5 sm:p-8 text-white shadow-xl overflow-hidden">
        <div className="absolute right-0 bottom-0 opacity-10 transform translate-x-1/4 translate-y-1/4 pointer-events-none">
          <Music className="w-64 h-64 sm:w-96 sm:h-96" />
        </div>
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="space-y-2.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold backdrop-blur-sm">
              <Sparkles className="w-3.5 h-3.5" />
              Cancionero Oficial
            </span>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight m-0 text-white">
              Hechos Comunidad Cristiana
            </h1>
            <p className="text-blue-100 max-w-xl text-sm sm:text-base m-0">
              Administra los acordes, transpone tonos al instante y prepara o imprime el listado de servicio.
            </p>

            {/* Quick Stats */}
            {!loading && !error && (
              <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                <span className="px-2.5 py-1 rounded-lg bg-white/15 font-semibold backdrop-blur-sm">
                  {songs.length} canciones
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-white/10 font-medium">
                  {alabanzaTotal} Alabanza
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-white/10 font-medium">
                  {adoracionTotal} Adoración
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Filter and Count Section */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white dark:bg-gray-900 p-3.5 sm:p-4 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm transition-colors duration-300">
        <div className="flex items-center justify-between sm:justify-start gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-gray-500" />
            <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
              {loading
                ? 'Cargando...'
                : `${filteredSongs.length} ${filteredSongs.length === 1 ? 'resultado' : 'resultados'}`}
            </span>
          </div>
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 text-xs font-semibold hover:bg-blue-100 dark:hover:bg-blue-900/60 transition-colors"
            >
              <span>&ldquo;{searchQuery}&rdquo;</span>
              <X className="w-3 h-3" />
            </button>
          )}
        </div>

        <div className="flex rounded-xl bg-gray-100 dark:bg-gray-800 p-1 w-full sm:w-auto">
          {(['Todos', 'Alabanza', 'Adoración'] as const).map(type => (
            <button
              type="button"
              key={type}
              onClick={() => setSelectedType(type)}
              className={`flex-1 sm:flex-none px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                selectedType === type
                  ? 'bg-white dark:bg-gray-700 text-blue-600 dark:text-blue-300 shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
              }`}
            >
              {type}
            </button>
          ))}
        </div>
      </div>

      {/* Songs Container */}
      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-3xl overflow-hidden shadow-sm transition-colors duration-300">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <Loader2 className="w-10 h-10 text-blue-600 dark:text-blue-400 animate-spin" />
            <p className="text-sm text-gray-500 dark:text-gray-400">Cargando repertorio...</p>
          </div>
        ) : error ? (
          <div className="p-8 sm:p-12 text-center space-y-4">
            <AlertCircle className="w-11 h-11 text-red-500 mx-auto" />
            <div>
              <p className="text-base font-bold text-gray-900 dark:text-white m-0">
                No se pudieron cargar las canciones
              </p>
              <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1">{error}</p>
            </div>
            <button
              type="button"
              onClick={retryLoad}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-all"
            >
              <RefreshCw className="w-4 h-4" />
              Reintentar
            </button>
          </div>
        ) : filteredSongs.length > 0 ? (
          <>
            {/* Mobile Card View (< md) — Zero horizontal scrolling */}
            <div className="md:hidden divide-y divide-gray-200 dark:divide-gray-800">
              {filteredSongs.map(song => {
                const yaAgregada = Boolean(getServiceEntry(song.id))
                const isToggling = togglingServiceId === song.id

                return (
                  <div
                    key={song.id}
                    onClick={() => onNavigate(`#/view-song/${song.id}`)}
                    className="p-4 active:bg-blue-50/50 dark:active:bg-blue-950/20 cursor-pointer transition-colors space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <h3 className="font-bold text-gray-950 dark:text-white text-base leading-snug m-0 truncate">
                          {song.name}
                        </h3>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 mb-0 truncate">
                          {song.author}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                          song.type === 'Alabanza'
                            ? 'bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-400 border border-orange-200 dark:border-orange-900/60'
                            : 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-900/60'
                        }`}
                      >
                        {song.type}
                      </span>
                    </div>

                    <div
                      className="flex items-center justify-between gap-2"
                      onClick={e => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        disabled={isToggling}
                        onClick={e => handleToggleService(song, e)}
                        className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                          yaAgregada
                            ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                            : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-950/70'
                        }`}
                      >
                        {isToggling ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : yaAgregada ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Plus className="w-3.5 h-3.5" />
                        )}
                        <span>{yaAgregada ? 'En listado' : 'Agregar al servicio'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onNavigate(`#/edit-song/${song.id}`)}
                        className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 hover:bg-amber-100 dark:hover:bg-amber-950/70 transition-colors"
                        title="Editar canción"
                        aria-label={`Editar ${song.name}`}
                      >
                        <Edit className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        disabled={deletingId === song.id}
                        onClick={e => handleDeleteSong(song, e)}
                        className="p-2 rounded-xl bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-950/70 disabled:opacity-50 transition-colors"
                        title="Eliminar canción"
                        aria-label={`Eliminar ${song.name}`}
                      >
                        {deletingId === song.id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Desktop Table View (>= md) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/70">
                    <th className="px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                      Nombre
                    </th>
                    <th className="px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                      Autor
                    </th>
                    <th className="px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                      Tipo
                    </th>
                    <th className="px-6 py-3.5 text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 text-right">
                      Opciones
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                  {filteredSongs.map(song => {
                    const yaAgregada = Boolean(getServiceEntry(song.id))
                    const isToggling = togglingServiceId === song.id

                    return (
                      <tr
                        key={song.id}
                        onClick={() => onNavigate(`#/view-song/${song.id}`)}
                        className="group hover:bg-blue-50/40 dark:hover:bg-blue-950/20 cursor-pointer transition-colors duration-200"
                      >
                        <td className="px-6 py-4">
                          <div className="font-semibold text-gray-950 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                            {song.name}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-400">
                          {song.author}
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                              song.type === 'Alabanza'
                                ? 'bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-400 border border-orange-200 dark:border-orange-900/60'
                                : 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-900/60'
                            }`}
                          >
                            {song.type}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right" onClick={e => e.stopPropagation()}>
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              disabled={isToggling}
                              onClick={e => handleToggleService(song, e)}
                              title={
                                yaAgregada
                                  ? 'Quitar del listado de servicio'
                                  : 'Agregar al listado de servicio'
                              }
                              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                                yaAgregada
                                  ? 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm'
                                  : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-950/70'
                              }`}
                            >
                              {isToggling ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : yaAgregada ? (
                                <Check className="w-3.5 h-3.5" />
                              ) : (
                                <Plus className="w-3.5 h-3.5" />
                              )}
                              <span>{yaAgregada ? 'En lista' : 'Agregar'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onNavigate(`#/edit-song/${song.id}`)}
                              className="p-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 hover:bg-amber-100 dark:hover:bg-amber-950/70 transition-colors"
                              title="Editar canción"
                              aria-label={`Editar ${song.name}`}
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              disabled={deletingId === song.id}
                              onClick={e => handleDeleteSong(song, e)}
                              className="p-1.5 rounded-xl bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-950/70 disabled:opacity-50 transition-colors"
                              title="Eliminar canción"
                              aria-label={`Eliminar ${song.name}`}
                            >
                              {deletingId === song.id ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <Trash2 className="w-4 h-4" />
                              )}
                            </button>
                            <ChevronRight className="w-5 h-5 text-gray-400 group-hover:text-blue-500 group-hover:translate-x-0.5 transition-all ml-1" />
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <div className="text-center py-16 px-4 text-gray-500 dark:text-gray-400 space-y-3">
            <p className="text-base font-semibold text-gray-700 dark:text-gray-300 m-0">
              No se encontraron canciones
            </p>
            <p className="text-xs text-gray-400 m-0">
              Intenta buscando con otro término, cambia el filtro o agrega una nueva canción.
            </p>
            {(searchQuery || selectedType !== 'Todos') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('')
                  setSelectedType('Todos')
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200 text-xs font-semibold hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
              >
                Limpiar filtros
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
