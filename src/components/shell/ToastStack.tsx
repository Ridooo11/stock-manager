import { CheckCircle, XCircle, AlertTriangle, Info, X } from 'lucide-react'
import { useUI } from '../../hooks/useUI'
import type { Toast } from '../../types'

const ICONS = {
  success: CheckCircle,
  error: XCircle,
  warning: AlertTriangle,
  info: Info,
}

function ToastItem({ toast, onClose }: { toast: Toast; onClose: () => void }) {
  const Icon = ICONS[toast.type]
  return (
    <div className={`toast ${toast.type}${toast.leaving ? ' leaving' : ''}`}>
      <div className="toast-icon"><Icon size={16} /></div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="toast-title">{toast.title}</div>
        {toast.body && <div className="toast-body">{toast.body}</div>}
      </div>
      <button className="toast-close" onClick={onClose}><X size={13} /></button>
    </div>
  )
}

export default function ToastStack() {
  const { toasts, closeToast } = useUI()
  if (!toasts.length) return null
  return (
    <div className="toast-stack">
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} onClose={() => closeToast(t.id)} />
      ))}
    </div>
  )
}
