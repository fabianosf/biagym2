import { createContext, useContext, useState, useCallback, ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { CheckCircle, AlertCircle, Info, X } from 'lucide-react'

// ─── Types ────────────────────────────────────────────────────────────────────
type ToastType = 'success' | 'error' | 'info'

interface Toast {
  id: string
  type: ToastType
  message: string
}

interface ToastContextValue {
  success: (msg: string) => void
  error: (msg: string) => void
  info: (msg: string) => void
}

// ─── Context ─────────────────────────────────────────────────────────────────
const ToastContext = createContext<ToastContextValue | null>(null)

// ─── Provider ────────────────────────────────────────────────────────────────
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])

  const add = useCallback((type: ToastType, message: string) => {
    const id = Math.random().toString(36).slice(2)
    setToasts((prev) => [...prev, { id, type, message }])
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 4000)
  }, [])

  const remove = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const value: ToastContextValue = {
    success: (msg) => add('success', msg),
    error: (msg) => add('error', msg),
    info: (msg) => add('info', msg),
  }

  return (
    <ToastContext.Provider value={value}>
      {children}
      {createPortal(
        <div className="fixed bottom-5 right-5 z-[9999] flex flex-col gap-2 w-80">
          {toasts.map((t) => (
            <ToastItem key={t.id} toast={t} onClose={() => remove(t.id)} />
          ))}
        </div>,
        document.body,
      )}
    </ToastContext.Provider>
  )
}

// ─── Single toast item ───────────────────────────────────────────────────────
const CONFIGS: Record<ToastType, { icon: typeof CheckCircle; bg: string; text: string; border: string }> = {
  success: { icon: CheckCircle, bg: 'bg-green-50',  text: 'text-green-800', border: 'border-green-200' },
  error:   { icon: AlertCircle, bg: 'bg-red-50',    text: 'text-red-800',   border: 'border-red-200'   },
  info:    { icon: Info,        bg: 'bg-blue-50',   text: 'text-blue-800',  border: 'border-blue-200'  },
}

function ToastItem({ toast, onClose }: { toast: Toast; onClose: () => void }) {
  const { icon: Icon, bg, text, border } = CONFIGS[toast.type]
  return (
    <div
      className={`flex items-start gap-3 p-4 rounded-xl border shadow-lg ${bg} ${border} animate-in slide-in-from-right-4 fade-in duration-200`}
    >
      <Icon size={18} className={`${text} flex-shrink-0 mt-0.5`} />
      <p className={`text-sm font-medium flex-1 ${text}`}>{toast.message}</p>
      <button onClick={onClose} className={`${text} opacity-60 hover:opacity-100 transition-opacity`}>
        <X size={14} />
      </button>
    </div>
  )
}

// ─── Hook ─────────────────────────────────────────────────────────────────────
export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>')
  return ctx
}
