import { useNavigate, useLocation } from 'react-router-dom'
import {
  LayoutDashboard, Package, Layers, ShoppingCart, TrendingUp,
  Users, Settings, Tag, Truck, MessageSquare, RefreshCw, LogOut,
} from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import type { Role } from '../../types'

interface NavItem {
  label: string
  path: string
  icon: React.ElementType
  badge?: string
  badgeVariant?: 'warn' | 'danger'
  roles: Role[]
}

const NAV: { section: string; items: NavItem[] }[] = [
  {
    section: 'Operaciones',
    items: [
      { label: 'Dashboard',  path: '/dashboard', icon: LayoutDashboard, roles: ['admin', 'vendedor', 'deposito'] },
      { label: 'Productos',  path: '/productos',  icon: Package,         roles: ['admin', 'vendedor', 'deposito'] },
      { label: 'Stock',      path: '/stock',      icon: Layers,          roles: ['admin', 'deposito'] },
      { label: 'Ventas',     path: '/ventas',     icon: ShoppingCart,    roles: ['admin', 'vendedor'] },
    ],
  },
  {
    section: 'MercadoLibre',
    items: [
      { label: 'Publicaciones', path: '/ml/publicaciones', icon: Tag,          roles: ['admin'] },
      { label: 'Órdenes',       path: '/ml/ordenes',       icon: Truck,        roles: ['admin', 'vendedor', 'deposito'] },
      { label: 'Preguntas',     path: '/ml/preguntas',     icon: MessageSquare, roles: ['admin', 'vendedor'] },
      { label: 'Logs de sync',  path: '/ml/logs',          icon: RefreshCw,    roles: ['admin', 'deposito'] },
    ],
  },
  {
    section: 'Análisis',
    items: [
      { label: 'Reportes', path: '/reportes', icon: TrendingUp, roles: ['admin'] },
    ],
  },
  {
    section: 'Administración',
    items: [
      { label: 'Usuarios',      path: '/usuarios',      icon: Users,    roles: ['admin'] },
      { label: 'Configuración', path: '/configuracion', icon: Settings, roles: ['admin'] },
    ],
  },
]

function initials(name: string) {
  return name.split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase()
}

const ROLE_LABEL: Record<Role, string> = {
  admin: 'Administrador',
  vendedor: 'Vendedor',
  deposito: 'Depósito',
}

export default function Sidebar() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const { profile, role, signOut } = useAuth()

  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-mark">SM</div>
        <span>Stock Manager</span>
      </div>

      {NAV.map(({ section, items }) => {
        const visible = items.filter((i) => i.roles.includes(role))
        if (!visible.length) return null
        return (
          <div key={section}>
            <div className="nav-section">{section}</div>
            {visible.map((item) => {
              const Icon = item.icon
              const active = pathname === item.path || pathname.startsWith(item.path + '/')
              return (
                <div
                  key={item.path}
                  className={`nav-item${active ? ' active' : ''}`}
                  onClick={() => navigate(item.path)}
                >
                  <Icon size={15} className="nav-icon" />
                  <span>{item.label}</span>
                  {item.badge && (
                    <span className={`nav-badge${item.badgeVariant ? ' ' + item.badgeVariant : ''}`}>
                      {item.badge}
                    </span>
                  )}
                </div>
              )
            })}
          </div>
        )
      })}

      <div className="sidebar-footer">
        <div className="user-chip" onClick={signOut} title="Cerrar sesión">
          <div className="avatar">{initials(profile?.nombre ?? 'U')}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="user-name" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {profile?.nombre ?? 'Usuario'}
            </div>
            <div className="user-role">{ROLE_LABEL[role]}</div>
          </div>
          <LogOut size={14} style={{ color: 'var(--text-4)', flexShrink: 0 }} />
        </div>
      </div>
    </aside>
  )
}
