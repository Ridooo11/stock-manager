import { CheckCircle, AlertTriangle, XCircle, Info } from 'lucide-react'
import { useUI } from '../../hooks/useUI'
import type { ToastType } from '../../types'

const ICONS: Record<ToastType, React.ElementType> = {
  success: CheckCircle,
  warning: AlertTriangle,
  error: XCircle,
  info: Info,
}

function timeAgo(iso: string) {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000
  if (diff < 60) return 'hace un momento'
  if (diff < 3600) return `hace ${Math.floor(diff / 60)}m`
  if (diff < 86400) return `hace ${Math.floor(diff / 3600)}h`
  return `hace ${Math.floor(diff / 86400)}d`
}

export default function NotifPanel() {
  const { notifs, markAllRead } = useUI()
  const unread = notifs.filter((n) => !n.leida).length

  return (
    <div className="popover notif-panel" style={{ position: 'absolute', top: '100%', right: 0, marginTop: 8 }}>
      <div className="notif-header">
        <span className="fw-600" style={{ fontSize: 13 }}>
          {unread > 0 ? `${unread} sin leer` : 'Notificaciones'}
        </span>
        {unread > 0 && (
          <button className="btn btn-ghost btn-sm" onClick={markAllRead}>Marcar todo</button>
        )}
      </div>
      <div className="notif-list">
        {notifs.length === 0 && (
          <div className="empty" style={{ padding: '24px 16px' }}>
            <p className="muted small">Sin notificaciones</p>
          </div>
        )}
        {notifs.map((n) => {
          const Icon = ICONS[n.tipo]
          return (
            <div key={n.id} className={`notif-item${!n.leida ? ' unread' : ''}`}>
              <div className={`notif-dot${n.leida ? ' invisible' : ''}`} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="notif-title">{n.titulo}</div>
                <div className="notif-desc">{n.descripcion}</div>
                <div className="notif-time">{timeAgo(n.creadaEn)}</div>
              </div>
              <Icon size={14} style={{ color: 'var(--text-4)', flexShrink: 0, marginTop: 2 }} />
            </div>
          )
        })}
      </div>
      <div style={{ padding: '10px 14px', borderTop: '1px solid var(--border)', textAlign: 'center' }}>
        <button className="btn btn-ghost btn-sm w-full" style={{ color: 'var(--accent-text)' }}>
          Ver todas las notificaciones
        </button>
      </div>
    </div>
  )
}
