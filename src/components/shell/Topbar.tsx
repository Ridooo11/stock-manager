import { Bell, Sun, Moon, ChevronRight } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { useUI } from '../../hooks/useUI'
import NotifPanel from './NotifPanel'

const BREADCRUMBS: Record<string, string[]> = {
  '/dashboard':        ['Dashboard'],
  '/productos':        ['Productos'],
  '/productos/nuevo':  ['Productos', 'Nuevo producto'],
  '/stock':            ['Stock e inventario'],
  '/ventas':           ['Ventas'],
  '/ventas/nueva':     ['Ventas', 'Nueva venta'],
  '/ml/publicaciones': ['MercadoLibre', 'Publicaciones'],
  '/ml/ordenes':       ['MercadoLibre', 'Órdenes'],
  '/ml/preguntas':     ['MercadoLibre', 'Preguntas'],
  '/ml/logs':          ['MercadoLibre', 'Logs de sincronización'],
  '/reportes':         ['Reportes'],
  '/usuarios':         ['Usuarios'],
  '/configuracion':    ['Configuración'],
}

export default function Topbar() {
  const { pathname } = useLocation()
  const { theme, toggleTheme, notifs, notifOpen, setNotifOpen } = useUI()

  const crumbs = BREADCRUMBS[pathname] ?? BREADCRUMBS[pathname.replace(/\/[^/]+$/, '/:id')] ?? []
  const unread = notifs.filter((n) => !n.leida).length

  return (
    <header className="topbar">
      <div className="row" style={{ flex: 1, minWidth: 0 }}>
        {crumbs.map((c, i) => (
          <span key={i} className="row" style={{ gap: 6, fontSize: 13, color: i < crumbs.length - 1 ? 'var(--text-3)' : 'var(--text)', fontWeight: i === crumbs.length - 1 ? 500 : 400 }}>
            {i > 0 && <ChevronRight size={13} style={{ color: 'var(--text-4)' }} />}
            {c}
          </span>
        ))}
      </div>

      <div className="row" style={{ gap: 4 }}>
        <button className="btn btn-icon btn-ghost" onClick={toggleTheme} title="Cambiar tema">
          {theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
        </button>

        <div style={{ position: 'relative' }} onClick={(e) => e.stopPropagation()}>
          <button
            className="btn btn-icon btn-ghost"
            onClick={() => setNotifOpen(!notifOpen)}
            title="Notificaciones"
            style={{ position: 'relative' }}
          >
            <Bell size={15} />
            {unread > 0 && (
              <span style={{
                position: 'absolute', top: 4, right: 4,
                width: 7, height: 7, borderRadius: '50%',
                background: 'var(--danger)', border: '1.5px solid var(--bg)',
              }} />
            )}
          </button>
          {notifOpen && <NotifPanel />}
        </div>
      </div>
    </header>
  )
}
