import { useMemo, useState } from 'react'
import { Download, FileText } from 'lucide-react'
import { useMovimientosFiltrados } from '../../hooks/useReportes'
import { formatDate, formatDateTime, getErrorMessage } from '../../lib/formatters'
import { exportToExcel, exportToPDF } from '../../lib/exporters'
import type { TipoMovimiento } from '../../types'

const TIPOS: { value: TipoMovimiento; label: string }[] = [
  { value: 'entrada',    label: 'Entrada' },
  { value: 'salida',     label: 'Salida' },
  { value: 'ajuste',     label: 'Ajuste' },
  { value: 'venta',      label: 'Venta' },
  { value: 'devolucion', label: 'Devolución' },
]

const TIPO_LABEL_MAP = new Map(TIPOS.map((t) => [t.value, t.label]))

const TIPO_BADGE: Record<string, string> = {
  entrada:    'success',
  salida:     'info',
  ajuste:     'warning',
  venta:      'info',
  devolucion: 'warning',
}

function toInputDate(d: Date) {
  return d.toISOString().slice(0, 10)
}

export default function MovimientosStock() {
  const [busqueda, setBusqueda]   = useState('')
  const [tipoSel, setTipoSel]     = useState<string>('todos')
  const [desde, setDesde]         = useState(toInputDate(new Date(new Date().getFullYear(), new Date().getMonth(), 1)))
  const [hasta, setHasta]         = useState(toInputDate(new Date()))

  const filtros = useMemo(() => ({
    tipos: tipoSel === 'todos' ? undefined : [tipoSel as TipoMovimiento],
    desde: desde ? new Date(desde + 'T00:00:00') : undefined,
    hasta: hasta ? new Date(hasta + 'T00:00:00') : undefined,
  }), [tipoSel, desde, hasta])

  const { data, isLoading, error } = useMovimientosFiltrados(filtros)

  const movimientos = useMemo(() => {
    if (!data) return []
    if (!busqueda) return data
    const q = busqueda.toLowerCase()
    return data.filter(
      (m) => m.producto_nombre?.toLowerCase().includes(q) || m.producto_sku?.toLowerCase().includes(q)
    )
  }, [data, busqueda])

  const totalesPorTipo = useMemo(() => {
    return TIPOS.reduce<Record<string, number>>((acc, t) => {
      acc[t.value] = movimientos.filter((m) => m.tipo === t.value).reduce((s, m) => s + Math.abs(m.cantidad), 0)
      return acc
    }, {})
  }, [movimientos])

  async function handleExcel() {
    try {
      await exportToExcel(`movimientos-${desde}-${hasta}`, [{
        name: 'Movimientos',
        headers: ['Fecha', 'Producto', 'SKU', 'Tipo', 'Cantidad', 'Stock anterior', 'Stock final', 'Usuario', 'Motivo'],
        rows: movimientos.map((m) => [
          formatDateTime(m.creado_en),
          m.producto_nombre ?? '—',
          m.producto_sku ?? '—',
          m.tipo,
          m.cantidad,
          m.stock_anterior,
          m.stock_final,
          m.usuario_nombre ?? '—',
          m.motivo ?? '—',
        ]),
      }])
    } catch (e) { console.error('Export Excel failed', e) }
  }

  async function handlePDF() {
    try {
      await exportToPDF({
        filename: `movimientos-${desde}`,
        title: 'Movimientos de stock',
        subtitle: `Del ${formatDate(desde + 'T00:00:00')} al ${formatDate(hasta + 'T00:00:00')}`,
        headers: ['Fecha', 'Producto', 'SKU', 'Tipo', 'Cantidad', 'Stk ant.', 'Stk fin.', 'Usuario'],
        rows: movimientos.map((m) => [
          formatDateTime(m.creado_en),
          m.producto_nombre ?? '—',
          m.producto_sku ?? '—',
          m.tipo,
          m.cantidad,
          m.stock_anterior,
          m.stock_final,
          m.usuario_nombre ?? '—',
        ]),
      })
    } catch (e) { console.error('Export PDF failed', e) }
  }

  if (error) return <div className="empty"><p className="muted small">{getErrorMessage(error)}</p></div>

  return (
    <div>
      <div className="table-wrap">
        <div className="table-toolbar" style={{ flexWrap: 'wrap', gap: 8 }}>
          <input
            type="text"
            placeholder="Buscar producto o SKU..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            className="btn btn-sm btn-default"
            style={{ fontFamily: 'inherit', minWidth: 200, textAlign: 'left' }}
          />
          <select
            className="btn btn-sm btn-default"
            value={tipoSel}
            onChange={(e) => setTipoSel(e.target.value)}
          >
            <option value="todos">Todos los tipos</option>
            {TIPOS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
          <input
            type="date"
            className="btn btn-sm btn-default"
            value={desde}
            onChange={(e) => setDesde(e.target.value)}
            style={{ fontFamily: 'inherit', cursor: 'pointer' }}
          />
          <span className="muted small">→</span>
          <input
            type="date"
            className="btn btn-sm btn-default"
            value={hasta}
            onChange={(e) => setHasta(e.target.value)}
            style={{ fontFamily: 'inherit', cursor: 'pointer' }}
          />
          <div className="spacer" />
          <button className="btn btn-sm btn-default" onClick={handleExcel}><Download size={14} />Excel</button>
          <button className="btn btn-sm btn-default" onClick={handlePDF}><FileText size={14} />PDF</button>
        </div>

        <table className="tbl">
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Producto</th>
              <th>SKU</th>
              <th>Tipo</th>
              <th className="num">Cantidad</th>
              <th className="num">Stk ant.</th>
              <th className="num">Stk fin.</th>
              <th>Usuario</th>
              <th>Motivo</th>
            </tr>
          </thead>
          <tbody>
            {isLoading && (
              <tr><td colSpan={9} style={{ textAlign: 'center', padding: 32, color: 'var(--text-3)' }}>Cargando...</td></tr>
            )}
            {!isLoading && movimientos.length === 0 && (
              <tr><td colSpan={9} style={{ textAlign: 'center', padding: 32, color: 'var(--text-3)' }}>Sin movimientos para los filtros seleccionados</td></tr>
            )}
            {movimientos.map((m) => (
              <tr key={m.id}>
                <td className="small">{formatDateTime(m.creado_en)}</td>
                <td style={{ fontSize: 13 }}>{m.producto_nombre}</td>
                <td className="sku">{m.producto_sku}</td>
                <td><span className={`badge ${TIPO_BADGE[m.tipo] ?? ''}`}>{TIPO_LABEL_MAP.get(m.tipo) ?? m.tipo}</span></td>
                <td className="num" style={{ fontFamily: 'var(--font-mono)', color: m.cantidad < 0 ? 'var(--danger)' : 'var(--success)' }}>
                  {m.cantidad > 0 ? '+' : ''}{m.cantidad}
                </td>
                <td className="num t-3">{m.stock_anterior}</td>
                <td className="num">{m.stock_final}</td>
                <td className="small">{m.usuario_nombre ?? '—'}</td>
                <td className="small t-3">{m.motivo ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="table-footer">
          <span>{movimientos.length} registros</span>
          <span style={{ display: 'flex', gap: 16 }}>
            {TIPOS.filter((t) => totalesPorTipo[t.value] > 0).map((t) => (
              <span key={t.value} className="small">
                <span className="t-3">{t.label}:</span>{' '}
                <span style={{ fontFamily: 'var(--font-mono)' }}>{totalesPorTipo[t.value]}</span>
              </span>
            ))}
          </span>
        </div>
      </div>
    </div>
  )
}
