import { CircleAlert, CircleCheck, X } from 'lucide-react'
import type { ReactNode } from 'react'
import { useCallback, useEffect, useRef, useState } from 'react'

import { ToastContext, type ShowToast, type ToastOptions } from './toastContext'

const DURATION_MS = 4_000
const DURATION_WITH_ACTION_MS = 9_000 // long enough to notice a slip and press Undo
const MAX_VISIBLE = 3

type Toast = ToastOptions & { id: number; message: string }

function ToastItem({ toast, onClose }: { toast: Toast; onClose: (id: number) => void }) {
  const [isPaused, setIsPaused] = useState(false)

  useEffect(() => {
    if (isPaused) return
    const duration = toast.action ? DURATION_WITH_ACTION_MS : DURATION_MS
    const id = window.setTimeout(() => onClose(toast.id), duration)
    return () => window.clearTimeout(id)
  }, [isPaused, onClose, toast])

  const Icon = toast.tone === 'danger' ? CircleAlert : CircleCheck

  return (
    <div
      className={`toast ${toast.tone ?? 'success'}`}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
    >
      <Icon size={18} aria-hidden="true" />
      <span>{toast.message}</span>
      {toast.action ? (
        <button
          type="button"
          className="toast-action"
          onClick={() => {
            toast.action?.onClick()
            onClose(toast.id)
          }}
        >
          {toast.action.label}
        </button>
      ) : null}
      <button
        type="button"
        className="toast-close"
        aria-label="Dismiss"
        onClick={() => onClose(toast.id)}
      >
        <X size={16} />
      </button>
    </div>
  )
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const nextId = useRef(0)

  const close = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const showToast = useCallback<ShowToast>((message, options) => {
    nextId.current += 1
    const toast = { ...options, id: nextId.current, message }
    setToasts((current) => [...current, toast].slice(-MAX_VISIBLE))
  }, [])

  return (
    <ToastContext.Provider value={showToast}>
      {children}
      <div className="toast-stack" role="status" aria-live="polite">
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onClose={close} />
        ))}
      </div>
    </ToastContext.Provider>
  )
}
