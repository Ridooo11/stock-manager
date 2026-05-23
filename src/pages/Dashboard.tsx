import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Plus, Download, Wallet, ShoppingCart, Truck, AlertTriangle,
  ArrowUp, ArrowDown, ArrowRight, MessageCircle, RefreshCw,
  BarChart2, ChevronRight,
} from 'lucide-react'
import { useProductos } from '../hooks/useProductos'
import { useMovimientosRecientes } from '../hooks/useMovimientos'
import { useAuth } from '../hooks/useAuth'
import { formatARS, timeAgo } from '../lib/formatters'

// ── Mock data (sales/ML — replaced when those modules are built) ─────────────

const VENTAS_HOY = { total: 399000, count: 14, totalAyer: 431000, countAyer: 11 }

const VENTAS_POR_DIA = [
  { dia: '01/05', deposito: 145000, ml: 89000 },
  { dia: '02/05', deposito: 178000, ml: 112000 },
  { dia: '03/05', deposito: 132000, ml: 78000 },
  { dia: '04/05', deposito: 95000,  ml: 64000 },
  { dia: '05/05', deposito: 201000, ml: 134000 },
  { dia: '06/05', deposito: 187000, ml: 98000 },
  { dia: '07/05', deposito: 156000, ml: 121000 },
  { dia: '08/05', deposito: 224000, ml: 145000 },
  { dia: '09/05', deposito: 198000, ml: 156000 },
  { dia: '10/05', deposito: 142000, ml: 89000 },
  { dia: '11/05', deposito: 167000, ml: 102000 },
  { dia: '12/05', deposito: 512000, ml: 134000 },
  { dia: '13/05', deposito: 286000, ml: 145000 },
  { dia: '14/05', deposito: 332000, ml: 67000 },
]

const TOP_PRODUCTOS = [
  { nombre: 'Auriculares JBL Tune 510BT',   sku: 'EL-AUR-001', vendidos: 34, ingreso: 1322600 },
  { nombre: 'Taladro Bosch GSB 550W',        sku: 'FE-TAL-022', vendidos: 18, ingreso: 1125000 },
  { nombre: 'Parlante JBL Go 3',             sku: 'EL-PAR-008', vendidos: 14, ingreso:  628600 },
  { nombre: 'Memoria microSD 128GB',         sku: 'EL-MEM-003', vendidos: 28, ingreso:  333200 },
  { nombre: 'Cable USB-C a Lightning',       sku: 'EL-CAB-014', vendidos: 42, ingreso:  146580 },
]

const ML_STATS = { activas: 89, pausadas: 12, sinVincular: 26, preguntas: 5, despachar: 2, visitas7d: 2341 }

// ── Helpers ───────────────────────────────────────────────────────────────────

function greeting(nombre: string | undefined) {
  const h = new Date().getHours()
  const saludo = h < 12 ? 'Buenos días' : h < 20 ? 'Buenas tardes' : 'Buenas noches'
  return `${saludo}, ${nombre?.split(' ')[0] ?? ''}`
}

function todayLabel() {
  return new Date().toLocaleDateString('es-AR', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  })
}

// ── Sub-components ────────────────────────────────────────────────────────────

function BarsChart({ data }: { data: typeof VENTAS_POR_DIA }) {
  const max = Math.max(...data.map((d) => d.deposito + d.ml))
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 5, height: 180, padding: '8px 0' }}>
      {data.map((d, i) => {
        const total = d.deposito + d.ml
        const totalPct = (total / max) * 100
        const depPct = (d.deposito / total) * totalPct
        const mlPct = totalPct - depPct
        return (
          <div
            key={i}
            style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5, height: '100%', justifyContent: 'flex-end', position: 'relative' }}
            className="dash-bar-col"
          >
            <div style={{ width: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', height: '100%' }}>
              <div style={{ height: `${mlPct}%`, background: 'var(--info)', borderRadius: '3px 3px 0 0', minHeight: total > 0 ? 2 : 0 }} />
              <div style={{ height: `${depPct}%`, background: 'var(--accent)', minHeight: total > 0 ? 2 : 0 }} />
            </div>
            <div className="tiny muted mono" style={{ fontSize: 10 }}>{d.dia.slice(0, 5)}</div>
            <div className="dash-bar-tooltip">
              <div style={{ fontSize: 11, fontWeight: 600, marginBottom: 2 }}>{d.dia}</div>
              <div className="tiny mono" style={{ color: 'var(--accent)' }}>Depósito {formatARS(d.deposito)}</div>
              <div className="tiny mono" style={{ color: 'var(--info)' }}>ML {formatARS(d.ml)}</div>
            </div>
          </div>
        )
      })}
    </div>
  )
}

function ChannelMix() {
  const dep = 68, ml = 32
  return (
    <>
      <div style={{ display: 'flex', height: 8, borderRadius: 999, overflow: 'hidden', marginBottom: 16 }}>
        <div style={{ width: `${dep}%`, background: 'var(--accent)' }} />
        <div style={{ width: `${ml}%`, background: 'var(--info)' }} />
      </div>
      <div className="col gap-3">
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
              <span style={{ width: 8, height: 8, borderRadius: 2, background: 'var(--accent)', flexShrink: 0 }} />
              Venta directa
            </span>
            <span className="mono fw-600" style={{ fontSize: 14 }}>{dep}%</span>
          </div>
          <div className="tiny muted mono" style={{ marginTop: 2 }}>$4.842.300 · 287 ventas</div>
        </div>
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
              <span style={{ width: 8, height: 8, borderRadius: 2, background: 'var(--info)', flexShrink: 0 }} />
              MercadoLibre
            </span>
            <span className="mono fw-600" style={{ fontSize: 14 }}>{ml}%</span>
          </div>
          <div className="tiny muted mono" style={{ marginTop: 2 }}>$2.278.500 · 146 ventas</div>
        </div>
        <div className="divider" />
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span className="small muted">Ticket promedio</span>
            <span className="mono small fw-500">$16.421</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
            <span className="small muted">Margen estimado</span>
            <span className="mono small fw-500" style={{ color: 'var(--success)' }}>38,2%</span>
          </div>
        </div>
      </div>
    </>
  )
}

function MLRow({
  icon, label, value, warn, onClick,
}: {
  icon: React.ReactNode
  label: string
  value: string
  warn?: boolean
  onClick?: () => void
}) {
  return (
    <div
      style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '6px 0', cursor: onClick ? 'pointer' : 'default' }}
      onClick={onClick}
    >
      <span style={{ color: 'var(--text-3)' }}>{icon}</span>
      <span style={{ fontSize: 13 }}>{label}</span>
      <span className="spacer" />
      <span className="mono" style={{ fontSize: 12.5, color: warn ? 'var(--warning-text)' : 'var(--text)', fontWeight: 500 }}>{value}</span>
      {onClick && <ChevronRight size={12} style={{ color: 'var(--text-4)' }} />}
    </div>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function DashboardPage() {
  const navigate = useNavigate()
  const { profile } = useAuth()
  const { data: productos = [] } = useProductos()
  const { data: movimientos = [] } = useMovimientosRecientes(6)

  const stockAlertas = useMemo(
    () => productos.filter((p) => p.stock_actual < p.stock_minimo),
    [productos]
  )

  const deltaPct = ((VENTAS_HOY.total - VENTAS_HOY.totalAyer) / VENTAS_HOY.totalAyer * 100).toFixed(1)
  const deltaCount = VENTAS_HOY.count - VENTAS_HOY.countAyer

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">{greeting(profile?.nombre)}</h1>
          <p className="page-subtitle" style={{ textTransform: 'capitalize' }}>
            {todayLabel()} · Resumen del depósito y MercadoLibre
          </p>
        </div>
        <div className="row gap-2">
          <button className="btn btn-default" onClick={() => navigate('/reportes')}>
            <Download size={13} />Exportar reporte
          </button>
          <button className="btn btn-accent" onClick={() => navigate('/ventas/nueva')}>
            <Plus size={14} />Nueva venta <span className="kbd">N</span>
          </button>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-4 gap-3 mb-4">
        <div className="stat">
          <div className="stat-label"><Wallet size={13} /> Ventas hoy</div>
          <div className="stat-value">{formatARS(VENTAS_HOY.total)}</div>
          <div className={`stat-delta ${Number(deltaPct) >= 0 ? 'up' : 'down'}`}>
            {Number(deltaPct) >= 0 ? <ArrowUp size={11} /> : <ArrowDown size={11} />}
            {Math.abs(Number(deltaPct))}% vs ayer
          </div>
        </div>
        <div className="stat">
          <div className="stat-label"><ShoppingCart size={13} /> Ventas hoy (cant.)</div>
          <div className="stat-value">{VENTAS_HOY.count}</div>
          <div className={`stat-delta ${deltaCount >= 0 ? 'up' : 'down'}`}>
            {deltaCount >= 0 ? <ArrowUp size={11} /> : <ArrowDown size={11} />}
            {Math.abs(deltaCount)} {Math.abs(deltaCount) === 1 ? 'más' : deltaCount >= 0 ? 'más' : 'menos'} que ayer
          </div>
        </div>
        <div className="stat">
          <div className="stat-label"><Truck size={13} /> Órdenes ML pendientes</div>
          <div className="stat-value">{ML_STATS.despachar}</div>
          <div className="stat-delta" style={{ color: 'var(--warning-text)' }}>
            <AlertTriangle size={11} /> Despachar hoy
          </div>
        </div>
        <div className="stat">
          <div className="stat-label"><AlertTriangle size={13} /> Stock crítico</div>
          <div className="stat-value">{stockAlertas.length}</div>
          <div className="stat-delta down">
            <ArrowDown size={11} />
            {stockAlertas.filter((p) => p.stock_actual === 0).length} sin stock
          </div>
        </div>
      </div>

      {/* Chart row */}
      <div className="grid gap-3 mb-4" style={{ gridTemplateColumns: '2fr 1fr' }}>
        <div className="card">
          <div className="card-header">
            <div>
              <p className="card-title">Ingresos últimos 14 días</p>
              <div className="tiny muted" style={{ marginTop: 2 }}>Por canal de venta</div>
            </div>
            <div className="row gap-3" style={{ fontSize: 12 }}>
              <span className="row gap-1">
                <span style={{ width: 8, height: 8, borderRadius: 2, background: 'var(--accent)', flexShrink: 0, alignSelf: 'center' }} />
                Depósito
              </span>
              <span className="row gap-1">
                <span style={{ width: 8, height: 8, borderRadius: 2, background: 'var(--info)', flexShrink: 0, alignSelf: 'center' }} />
                MercadoLibre
              </span>
              <select className="select" style={{ height: 26, fontSize: 12 }}>
                <option>Últimos 14 días</option>
                <option>Últimos 30 días</option>
                <option>Últimos 90 días</option>
              </select>
            </div>
          </div>
          <div style={{ padding: '16px 20px 12px' }}>
            <BarsChart data={VENTAS_POR_DIA} />
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <p className="card-title">Mix de canales</p>
            <span className="tiny muted">últimos 30 días</span>
          </div>
          <div className="card-body">
            <ChannelMix />
          </div>
        </div>
      </div>

      {/* Bottom row: top products + stock alerts */}
      <div className="grid gap-3 mb-4" style={{ gridTemplateColumns: '1.4fr 1fr' }}>
        <div className="card">
          <div className="card-header">
            <p className="card-title">Productos más vendidos</p>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/reportes')}>
              Ver reporte <ArrowRight size={11} />
            </button>
          </div>
          <table className="tbl">
            <thead>
              <tr>
                <th>Producto</th>
                <th>SKU</th>
                <th className="num">Unid.</th>
                <th className="num">Ingreso</th>
              </tr>
            </thead>
            <tbody>
              {TOP_PRODUCTOS.map((p, i) => (
                <tr key={p.sku}>
                  <td>
                    <div className="row gap-2">
                      <span style={{
                        width: 18, height: 18, borderRadius: 4,
                        background: 'var(--bg-subtle)', display: 'grid', placeItems: 'center',
                        fontSize: 10, color: 'var(--text-3)', fontFamily: 'var(--font-mono)',
                        flexShrink: 0,
                      }}>
                        {i + 1}
                      </span>
                      {p.nombre}
                    </div>
                  </td>
                  <td className="sku">{p.sku}</td>
                  <td className="num">{p.vendidos}</td>
                  <td className="num mono">{formatARS(p.ingreso)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card">
          <div className="card-header">
            <p className="card-title">Alertas de stock</p>
            <span className="badge warning"><span className="dot" />{stockAlertas.length} productos</span>
          </div>
          <div style={{ padding: '4px 4px' }}>
            {stockAlertas.slice(0, 5).map((p) => (
              <div
                key={p.id}
                className="dash-hover-row"
                onClick={() => navigate(`/productos/${p.id}`)}
              >
                <div className="img-ph" style={{ width: 30, height: 30, flexShrink: 0 }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {p.nombre}
                  </div>
                  <div className="tiny muted mono">{p.sku} · mín {p.stock_minimo}</div>
                </div>
                <span className={`badge ${p.stock_actual === 0 ? 'danger' : 'warning'}`}>
                  <span className="dot" />
                  {p.stock_actual === 0 ? 'Sin stock' : `${p.stock_actual} u.`}
                </span>
              </div>
            ))}
            {stockAlertas.length === 0 && (
              <div className="empty" style={{ padding: '24px 16px' }}>
                <p className="small muted">Sin alertas de stock.</p>
              </div>
            )}
            <div style={{ padding: 8, borderTop: '1px solid var(--border)' }}>
              <button className="btn btn-ghost btn-sm w-full" onClick={() => navigate('/stock')}>
                Ver todas las alertas
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Activity + ML status */}
      <div className="grid gap-3" style={{ gridTemplateColumns: '1fr 1fr' }}>
        <div className="card">
          <div className="card-header">
            <p className="card-title">Actividad reciente</p>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/stock')}>
              Movimientos <ArrowRight size={11} />
            </button>
          </div>
          <div style={{ padding: 4 }}>
            {movimientos.length === 0 && (
              <div className="empty" style={{ padding: '24px 16px' }}>
                <p className="small muted">Sin movimientos recientes.</p>
              </div>
            )}
            {movimientos.map((m) => {
              const isEntrada = m.tipo === 'entrada'
              const isSalida  = m.tipo === 'salida' || m.tipo === 'venta'
              const bgColor = isEntrada ? 'var(--success-soft)' : isSalida ? 'var(--info-soft)' : 'var(--warning-soft)'
              const fgColor = isEntrada ? 'var(--success)' : isSalida ? 'var(--info)' : 'var(--warning-text)'
              return (
                <div key={m.id} style={{ padding: '8px 12px', display: 'flex', gap: 10, alignItems: 'center', borderRadius: 6 }}>
                  <div style={{
                    width: 24, height: 24, borderRadius: 999, display: 'grid', placeItems: 'center',
                    background: bgColor, color: fgColor, flexShrink: 0,
                  }}>
                    {isEntrada ? <ArrowDown size={12} /> : isSalida ? <ArrowUp size={12} /> : <RefreshCw size={12} />}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 12.5 }}>{m.motivo ?? m.tipo}</div>
                    <div className="tiny muted mono">
                      {m.usuario_nombre} · {timeAgo(m.creado_en)}
                    </div>
                  </div>
                  <div className="mono" style={{ fontSize: 12.5, color: m.cantidad >= 0 ? 'var(--success)' : 'var(--danger)' }}>
                    {m.cantidad > 0 ? `+${m.cantidad}` : m.cantidad}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <p className="card-title">MercadoLibre — estado</p>
            <span className="badge success"><span className="dot" />Conectado</span>
          </div>
          <div className="card-body">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 16 }}>
              <div>
                <div className="tiny muted">Activas</div>
                <div style={{ fontSize: 22, fontWeight: 600, letterSpacing: '-0.02em' }}>{ML_STATS.activas}</div>
              </div>
              <div>
                <div className="tiny muted">Pausadas</div>
                <div style={{ fontSize: 22, fontWeight: 600, letterSpacing: '-0.02em' }}>{ML_STATS.pausadas}</div>
              </div>
              <div>
                <div className="tiny muted">Sin vincular</div>
                <div style={{ fontSize: 22, fontWeight: 600, letterSpacing: '-0.02em', color: 'var(--warning-text)' }}>{ML_STATS.sinVincular}</div>
              </div>
            </div>
            <div className="divider mb-3" />
            <div className="col gap-2">
              <MLRow
                icon={<MessageCircle size={13} />}
                label="Preguntas sin responder"
                value={String(ML_STATS.preguntas)}
                warn
                onClick={() => navigate('/ml/preguntas')}
              />
              <MLRow
                icon={<Truck size={13} />}
                label="Órdenes a despachar"
                value={String(ML_STATS.despachar)}
                warn
                onClick={() => navigate('/ml/ordenes')}
              />
              <MLRow
                icon={<RefreshCw size={13} />}
                label="Última sincronización"
                value="hace 4 min"
                onClick={() => navigate('/ml/logs')}
              />
              <MLRow
                icon={<BarChart2 size={13} />}
                label="Visitas a publicaciones (7d)"
                value={ML_STATS.visitas7d.toLocaleString('es-AR')}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
