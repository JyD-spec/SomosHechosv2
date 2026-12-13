import { createContext, useContext } from 'react'

export type ToastType = 'success' | 'error' | 'info'

export interface ToastMessage {
  id: number
  text: string
  type: ToastType
}

export interface AppFeedbackContextProps {
  showToast: (text: string, type?: ToastType) => void
  serviceCount: number
  setServiceCount: (count: number) => void
  refreshServiceCount: () => Promise<void>
}

export const AppFeedbackContext = createContext<AppFeedbackContextProps | undefined>(undefined)

export const useAppFeedback = () => {
  const context = useContext(AppFeedbackContext)
  if (!context) {
    throw new Error('useAppFeedback must be used within an AppFeedbackProvider')
  }
  return context
}
