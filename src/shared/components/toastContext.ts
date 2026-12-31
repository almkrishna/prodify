import { createContext, useContext } from 'react'

export type ToastOptions = {
  tone?: 'success' | 'danger'
  action?: { label: string; onClick: () => void }
}

export type ShowToast = (message: string, options?: ToastOptions) => void

export const ToastContext = createContext<ShowToast | null>(null)

export function useToast(): ShowToast {
  const showToast = useContext(ToastContext)
  if (!showToast) {
    throw new Error('useToast must be used within ToastProvider.')
  }
  return showToast
}
