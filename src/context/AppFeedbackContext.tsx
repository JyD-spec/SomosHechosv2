import React, { useState, useCallback, useEffect, useRef } from 'react'
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react'
import { supabase } from '../lib/supabaseClient'
import { AppFeedbackContext, type ToastMessage, type ToastType } from './appFeedbackStore'

export const AppFeedbackProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastMessage[]>([])
  const [serviceCount, setServiceCount] = useState<number>(0)
  const nextIdRef = useRef(1)

  const dismissToast = useCallback((id: number) => {
    setToasts(prev => prev.filter(t => t.id !== id))
  }, [])

  const showToast = useCallback((text: string, type: ToastType = 'success') => {
    const id = nextIdRef.current++
    setToasts(prev => [...prev.slice(-2), { id, text, type }])
    window.setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id))
    }, 3200)
  }, [])

  const refreshServiceCount = useCallback(async () => {
    try {
      const { count, error } = await supabase
        .from('ListadoDeServicio')
        .select('id', { count: 'exact', head: true })

      if (!error && typeof count === 'number') {
        setServiceCount(count)
      }
    } catch {
      // ignore transient network errors for badge count
    }
  }, [])

  useEffect(() => {
    let active = true
    const loadCount = async () => {
      try {
        const { count, error } = await supabase
          .from('ListadoDeServicio')
          .select('id', { count: 'exact', head: true })

        if (active && !error && typeof count === 'number') {
          setServiceCount(count)
        }
      } catch {
        // ignore
      }
    }
    void loadCount()
    return () => {
      active = false
    }
  }, [])

  return (
    <AppFeedbackContext.Provider
      value={{ showToast, serviceCount, setServiceCount, refreshServiceCount }}
    >
      {children}

      {/* Toast stack */}
      {toasts.length > 0 && (
        <div
          className="fixed bottom-20 sm:bottom-6 left-4 right-4 sm:left-6 sm:right-auto z-[80] flex flex-col gap-2 pointer-events-none max-w-sm print:hidden"
          role="status"
          aria-live="polite"
        >
          {toasts.map(toast => (
            <div
              key={toast.id}
              className={`pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-xl border backdrop-blur-md text-sm font-medium transition-all ${
                toast.type === 'success'
                  ? 'bg-emerald-600/95 text-white border-emerald-500'
                  : toast.type === 'error'
                  ? 'bg-red-600/95 text-white border-red-500'
                  : 'bg-gray-900/95 dark:bg-gray-800/95 text-white border-gray-700'
              }`}
            >
              {toast.type === 'success' && <CheckCircle2 className="w-4 h-4 shrink-0" />}
              {toast.type === 'error' && <AlertCircle className="w-4 h-4 shrink-0" />}
              {toast.type === 'info' && <Info className="w-4 h-4 shrink-0" />}
              <span className="flex-1 leading-snug">{toast.text}</span>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="p-0.5 rounded-lg opacity-80 hover:opacity-100 transition-opacity"
                aria-label="Cerrar notificación"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </AppFeedbackContext.Provider>
  )
}
