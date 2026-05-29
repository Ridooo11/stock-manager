import { useMemo } from 'react'
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { Download, FileText, Wifi } from 'lucide-react'
import { usePublicacionesMLReporte, useOrdenesMLPeriodo, usePreguntasPendientes, type Periodo } from '../../hooks/useReportes'
import { formatARS, formatDateTime } from '../../lib/formatters'
import { exportToExcel, exportToPDF, filenameDate } from '../../lib/exporters'
import type { MLItem, MLOrder } from '../../lib/api/reportes'
import { ML_NO_CONECTADO } from '../../lib/api/ml'

const ESTADO_LABEL: Record<string, string> = {
  active: 'Activa',
  paused: 'Pausada',
  closed: 'Finalizada',
}

const ESTADO_BADGE: Record<string, string> = {
  active: 'success',
  paused: 'warning',
  closed: '',
}

const PIE_COLORS = ['#22c55e', '#facc15', '#94a3b8']

function MLDesconectado() {
  return (
    <div className="card" style={{ textAlign: 'center', padding: '48px 32px' }}>
      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 16 }}>
        <div style={{
          width: 48, height: 48, borderRadius: '50%',
          background: 'var(--bg-subtle)', display: 'grid', placeItems: 'center',
          color: 'var(--text-4)',
        }}>
          <Wifi size={22} />
        </div>
      </div>
      <p className="fw-600" style={{ fontSize: 15, marginBottom: 6 }}>MercadoLibre no está conectado</p>
      <p className="muted small" style={{ marginBottom: 20 }}>Conectá tu cuenta para ver el reporte de performance.</p>
      <a href="/configuracion" className="btn btn-default btn-sm">Ir a Configuración</a>
    </div>
  )
}

export default function PerformanceML({ periodo }: { periodo: Periodo }) {
  const pubQuery     = usePublicacionesMLReporte()
  const ordenesQuery = useOrdenesMLPeriodo(periodo)
  const pregQuery    = usePreguntasPendientes()

  const mlDesconectado = (
    pubQuery.error?.message === ML_NO_CONECTADO ||
    ordenesQuery.error?.message === ML_NO_CONECTADO
  )

  const publicaciones: MLItem[] = pubQuery.data ?? []
  const ordenes: MLOrder[]       = ordenesQuery.data ?? []
  const preguntasPendientes      = pregQuery.data ?? 0

  const activas    = publicaciones.filter((p) => p.status === 'active').length
  const pausadas   = publicaciones.filter((p) => p.status === 'paused').length
  const cerradas   = publicaciones.filter((p) => p.status === 'closed').length

  const pieData = useMemo(() => [
    { name: 'Activas',    value: activas },
    { name: 'Pausadas',   value: pausadas },
    { name: 'Finalizadas', value: cerradas },
  ].filter((d) => d.value > 0), [activas, pausadas, cerradas])

  const totalOrdenes = useMemo(
    () => ordenes.reduce((s, o) => s + o.total_amount, 0),
    [ordenes]
  )

  async function handleExcel() {
    try {
      await exportToExcel(`ml-performance-${filenameDate(periodo.desde)}`, [
        {
          name: 'Publicaciones',
          headers: ['ID ML', 'Nombre', 'Precio', 'Stock', 'Estado', 'Vendidos'],
          rows: publicaciones.map((p) => [
            p.id, p.title, p.price, p.available_quantity,
            ESTADO_LABEL[p.status] ?? p.status,
            p.sold_quantity,
          ]),
        },
        {
          name: 'Órdenes',
          headers: ['ID', 'Fecha', 'Comprador', 'Producto', 'Cantidad', 'Total', 'Estado'],
          rows: ordenes.map((o) => [
            String(o.id),
            formatDateTime(o.date_created),
            o.buyer.nickname,
            o.order_items[0]?.item.title ?? '—',
            o.order_items.reduce((s, i) => s + i.quantity, 0),
            o.total_amount,
            o.status,
          ]),
        },
      ])
    } catch (e) { console.error('Export Excel failed', e) }
  }

  async function handlePDF() {
    try {
      await exportToPDF({
        filename: `ml-publicaciones-${filenameDate(periodo.desde)}`,
        title: 'MercadoLibre — Publicaciones',
        headers: ['ID ML', 'Nombre', 'Precio', 'Stock', 'Estado', 'Vendidos'],
        rows: publicaciones.map((p) => [
          p.id, p.title, formatARS(p.price), p.available_quantity,
          ESTADO_LABEL[p.status] ?? p.status,
          p.sold_quantity,
        ]),
      })
    } catch (e) { console.error('Export PDF failed', e) }
  }

  if (mlDesconectado) return <MLDesconectado />

  const isLoading  = pubQuery.isLoading || ordenesQuery.isLoading
  const isFetching = pubQuery.isFetching || ordenesQuery.isFetching

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20, opacity: isFetching ? 0.7 : 1, transition: 'opacity 150ms' }}>
      <div className="grid grid-4 gap-3">
        <div className="stat">
          <div className="stat-label">Publicaciones activas</div>
          <div className="stat-value" style={{ fontSize: 22 }}>{isLoading ? '—' : activas}</div>
        </div>
        <div className="stat">
          <div className="stat-label">Pausadas</div>
          <div className="stat-value" style={{ fontSize: 22 }}>{isLoading ? '—' : pausadas}</div>
        </div>
        <div className="stat">
          <div className="stat-label">Preguntas pendientes</div>
          <div className="stat-value" style={{ fontSize: 22 }}>{pregQuery.isLoading ? '—' : preguntasPendientes}</div>
        </div>
        <div className="stat">
          <div className="stat-label">Órdenes del período</div>
          <div className="stat-value" style={{ fontSize: 18 }}>{isLoading ? '—' : formatARS(totalOrdenes)}</div>
        </div>
      </div>

      {pieData.length > 0 && (
        <div className="card">
          <div className="card-header">
            <span className="card-title">Estado de publicaciones</span>
          </div>
          <div className="card-body" style={{ display: 'flex', justifyContent: 'center' }}>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={70} label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}>
                  {pieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(v) => [v, '']} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <div className="table-wrap">
        <div className="table-toolbar">
          <span className="small fw-500">Publicaciones</span>
          <div className="spacer" />
          <button className="btn btn-sm btn-default" onClick={handleExcel}><Download size={14} />Excel</button>
          <button className="btn btn-sm btn-default" onClick={handlePDF}><FileText size={14} />PDF</button>
        </div>
        <table className="tbl">
          <thead>
            <tr>
              <th>ID ML</th>
              <th>Nombre</th>
              <th className="num">Precio</th>
              <th className="num">Stock</th>
              <th>Estado</th>
              <th className="num">Vendidos</th>
            </tr>
          </thead>
          <tbody>
            {isLoading && <tr><td colSpan={6} style={{ textAlign: 'center', padding: 32, color: 'var(--text-3)' }}>Cargando...</td></tr>}
            {!isLoading && publicaciones.length === 0 && <tr><td colSpan={6} style={{ textAlign: 'center', padding: 32, color: 'var(--text-3)' }}>Sin publicaciones</td></tr>}
            {publicaciones.map((p) => (
              <tr key={p.id}>
                <td className="sku">{p.id}</td>
                <td style={{ fontSize: 13 }}>{p.title}</td>
                <td className="num">{formatARS(p.price)}</td>
                <td className="num">{p.available_quantity}</td>
                <td><span className={`badge ${ESTADO_BADGE[p.status] ?? ''}`}>{ESTADO_LABEL[p.status] ?? p.status}</span></td>
                <td className="num">{p.sold_quantity}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="table-wrap">
        <div className="table-toolbar">
          <span className="small fw-500">Órdenes del período</span>
        </div>
        <table className="tbl">
          <thead>
            <tr>
              <th>ID</th>
              <th>Fecha</th>
              <th>Comprador</th>
              <th>Producto</th>
              <th className="num">Cant.</th>
              <th className="num">Total</th>
              <th>Estado</th>
            </tr>
          </thead>
          <tbody>
            {ordenesQuery.isLoading && <tr><td colSpan={7} style={{ textAlign: 'center', padding: 32, color: 'var(--text-3)' }}>Cargando...</td></tr>}
            {!ordenesQuery.isLoading && ordenes.length === 0 && <tr><td colSpan={7} style={{ textAlign: 'center', padding: 32, color: 'var(--text-3)' }}>Sin órdenes en el período</td></tr>}
            {ordenes.map((o) => (
              <tr key={o.id}>
                <td className="sku">{o.id}</td>
                <td className="small">{formatDateTime(o.date_created)}</td>
                <td className="small">{o.buyer.nickname}</td>
                <td style={{ fontSize: 13 }}>{o.order_items[0]?.item.title ?? '—'}</td>
                <td className="num">{o.order_items.reduce((s, i) => s + i.quantity, 0)}</td>
                <td className="num">{formatARS(o.total_amount)}</td>
                <td><span className="badge">{o.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
        {ordenes.length > 0 && (
          <div className="table-footer">
            <span>{ordenes.length} órdenes</span>
            <span style={{ fontFamily: 'var(--font-mono)' }}>{formatARS(totalOrdenes)}</span>
          </div>
        )}
      </div>
    </div>
  )
}
