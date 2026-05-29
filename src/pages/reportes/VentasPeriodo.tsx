import { useMemo, useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, CartesianGrid } from 'recharts'
import { Download, FileText } from 'lucide-react'
import { useVentasPeriodo, type Periodo } from '../../hooks/useReportes'
import { useAuth } from '../../hooks/useAuth'
import { formatARS, formatDate, formatDateTime, getErrorMessage } from '../../lib/formatters'
import { exportToExcel, exportToPDF, filenameDate } from '../../lib/exporters'
import type { Venta } from '../../types'
import styles from './VentasPeriodo.module.css'

type Canal = 'todos' | 'deposito' | 'mercadolibre'

const METODO_LABEL: Record<string, string> = {
  efectivo:         'Efectivo',
  tarjeta:          'Tarjeta',
  transferencia:    'Transferencia',
  cuenta_corriente: 'Cta. corriente',
}

const CANAL_LABEL: Record<string, string> = {
  deposito:      'Depósito',
  mercadolibre:  'MercadoLibre',
}

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null
  return (
    <div style={{
      background: 'var(--bg-elevated)', border: '1px solid var(--border)',
      borderRadius: 8, padding: '10px 14px', fontSize: 12,
    }}>
      <div style={{ fontWeight: 600, marginBottom: 6 }}>{label}</div>
      {payload.map((p: any) => (
        <div key={p.dataKey} style={{ color: p.color, marginBottom: 2 }}>
          {p.name}: {formatARS(p.value)}
        </div>
      ))}
    </div>
  )
}

function agregarPorDia(ventas: Venta[]) {
  const mapa = new Map<string, { dia: string; deposito: number; ml: number }>()
  for (const v of ventas) {
    if (v.estado === 'anulada') continue
    const dia = formatDate(v.creado_en)
    if (!mapa.has(dia)) mapa.set(dia, { dia, deposito: 0, ml: 0 })
    const e = mapa.get(dia)!
    if (v.canal === 'deposito') e.deposito += v.total
    else e.ml += v.total
  }
  return Array.from(mapa.values()).sort((a, b) => a.dia.localeCompare(b.dia))
}

export default function VentasPeriodo({ periodo }: { periodo: Periodo }) {
  const { role } = useAuth()
  const { data, isLoading, isFetching, error } = useVentasPeriodo(periodo)
  const [canal, setCanal]         = useState<Canal>('todos')
  const [vendedor, setVendedor]   = useState<string>('todos')

  const ventas = useMemo(() => {
    if (!data) return []
    let r = data
    if (canal !== 'todos') r = r.filter((v) => v.canal === canal)
    if (vendedor !== 'todos') r = r.filter((v) => v.vendedor_id === vendedor || v.vendedor_nombre === vendedor)
    return r
  }, [data, canal, vendedor])

  const { activas, total, totalDeposito, totalML } = useMemo(() => {
    const activas = ventas.filter((v) => v.estado !== 'anulada')
    let total = 0, totalDeposito = 0, totalML = 0
    for (const v of activas) {
      total += v.total
      if (v.canal === 'deposito') totalDeposito += v.total
      else totalML += v.total
    }
    return { activas, total, totalDeposito, totalML }
  }, [ventas])
  const ticketPromedio = activas.length ? total / activas.length : 0
  const canalDominante = totalDeposito >= totalML ? 'Depósito' : 'MercadoLibre'

  const chartData = useMemo(() => agregarPorDia(ventas), [ventas])

  const vendedores = useMemo(() => {
    if (!data) return []
    const nombres = new Map<string, string>()
    data.forEach((v) => { if (v.vendedor_nombre) nombres.set(v.vendedor_nombre, v.vendedor_nombre) })
    return Array.from(nombres.values())
  }, [data])

  async function handleExcelExport() {
    try {
      await exportToExcel(`ventas-${filenameDate(periodo.desde)}-${filenameDate(periodo.hasta)}`, [{
        name: 'Ventas',
        headers: ['N°', 'Fecha', 'Canal', 'Cliente', 'Vendedor', 'Método pago', 'Estado', 'Total'],
        rows: ventas.map((v) => [
          v.numero ?? '—',
          formatDateTime(v.creado_en),
          CANAL_LABEL[v.canal] ?? v.canal,
          v.cliente ?? 'Mostrador',
          v.vendedor_nombre ?? '—',
          METODO_LABEL[v.metodo_pago] ?? v.metodo_pago,
          v.estado,
          v.total,
        ]),
      }])
    } catch (e) { console.error('Export Excel failed', e) }
  }

  async function handlePDFExport() {
    try {
      await exportToPDF({
        filename: `ventas-${filenameDate(periodo.desde)}`,
        title: 'Ventas por período',
        subtitle: `Del ${formatDate(periodo.desde.toISOString())} al ${formatDate(periodo.hasta.toISOString())}`,
        headers: ['N°', 'Fecha', 'Canal', 'Cliente', 'Vendedor', 'Método pago', 'Estado', 'Total'],
        rows: ventas.map((v) => [
          v.numero ?? '—',
          formatDateTime(v.creado_en),
          CANAL_LABEL[v.canal] ?? v.canal,
          v.cliente ?? 'Mostrador',
          v.vendedor_nombre ?? '—',
          METODO_LABEL[v.metodo_pago] ?? v.metodo_pago,
          v.estado,
          formatARS(v.total),
        ]),
      })
    } catch (e) { console.error('Export PDF failed', e) }
  }

  if (isLoading) return <div className="empty"><p className="muted small">Cargando ventas...</p></div>
  if (error) return <div className="empty"><p className="muted small">{getErrorMessage(error)}</p></div>

  return (
    <div className={styles.root} style={{ opacity: isFetching ? 0.7 : 1, transition: 'opacity 150ms' }}>
      <div className="grid grid-4 gap-3 mb-4">
        <div className="stat">
          <div className="stat-label">Total vendido</div>
          <div className="stat-value" style={{ fontSize: 22 }}>{formatARS(total)}</div>
        </div>
        <div className="stat">
          <div className="stat-label">Ventas</div>
          <div className="stat-value" style={{ fontSize: 22 }}>{activas.length}</div>
        </div>
        <div className="stat">
          <div className="stat-label">Ticket promedio</div>
          <div className="stat-value" style={{ fontSize: 22 }}>{formatARS(ticketPromedio)}</div>
        </div>
        <div className="stat">
          <div className="stat-label">Canal dominante</div>
          <div className="stat-value" style={{ fontSize: 18 }}>{canalDominante}</div>
        </div>
      </div>

      {chartData.length > 0 && (
        <div className="card mb-4">
          <div className="card-header">
            <span className="card-title">Ventas diarias</span>
          </div>
          <div className="card-body" style={{ paddingTop: 8 }}>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={chartData} margin={{ top: 4, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="dia" tick={{ fontSize: 11, fill: 'var(--text-3)' }} />
                <YAxis tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} tick={{ fontSize: 11, fill: 'var(--text-3)' }} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="deposito" name="Depósito"     stackId="a" fill="#22c55e" radius={[0, 0, 0, 0]} />
                <Bar dataKey="ml"       name="MercadoLibre" stackId="a" fill="#facc15" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <div className="table-wrap">
        <div className="table-toolbar">
          <select
            className="btn btn-sm btn-default"
            value={canal}
            onChange={(e) => setCanal(e.target.value as Canal)}
          >
            <option value="todos">Todos los canales</option>
            <option value="deposito">Depósito</option>
            <option value="mercadolibre">MercadoLibre</option>
          </select>
          {role === 'admin' && (
            <select
              className="btn btn-sm btn-default"
              value={vendedor}
              onChange={(e) => setVendedor(e.target.value)}
            >
              <option value="todos">Todos los vendedores</option>
              {vendedores.map((v) => <option key={v} value={v}>{v}</option>)}
            </select>
          )}
          <div className="spacer" />
          <button className="btn btn-sm btn-default" onClick={handleExcelExport}>
            <Download size={14} />Excel
          </button>
          <button className="btn btn-sm btn-default" onClick={handlePDFExport}>
            <FileText size={14} />PDF
          </button>
        </div>
        <table className="tbl">
          <thead>
            <tr>
              <th>N°</th>
              <th>Fecha</th>
              <th>Canal</th>
              <th>Cliente</th>
              <th>Vendedor</th>
              <th>Método pago</th>
              <th>Estado</th>
              <th className="num">Total</th>
            </tr>
          </thead>
          <tbody>
            {ventas.length === 0 && (
              <tr><td colSpan={8} style={{ textAlign: 'center', padding: 32, color: 'var(--text-3)' }}>Sin ventas en el período seleccionado</td></tr>
            )}
            {ventas.map((v) => (
              <tr key={v.id}>
                <td className="sku">{v.numero ?? '—'}</td>
                <td className="small">{formatDateTime(v.creado_en)}</td>
                <td>
                  <span className={`badge ${v.canal === 'mercadolibre' ? 'ml' : ''}`}>
                    {CANAL_LABEL[v.canal] ?? v.canal}
                  </span>
                </td>
                <td>{v.cliente ?? <span className="muted">Mostrador</span>}</td>
                <td>{v.vendedor_nombre ?? '—'}</td>
                <td className="small">{METODO_LABEL[v.metodo_pago] ?? v.metodo_pago}</td>
                <td>
                  {v.estado === 'anulada'
                    ? <span className="badge danger">Anulada</span>
                    : <span className="badge success">Completada</span>
                  }
                </td>
                <td className="num">{formatARS(v.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="table-footer">
          <span>{ventas.length} registros · {activas.length} completadas · {ventas.length - activas.length} anuladas</span>
          <span style={{ fontFamily: 'var(--font-mono)' }}>{formatARS(total)}</span>
        </div>
      </div>
    </div>
  )
}
