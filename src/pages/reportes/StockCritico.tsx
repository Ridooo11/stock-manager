import { useMemo, useState } from 'react'
import { Download, FileText, AlertTriangle } from 'lucide-react'
import { useStockCritico } from '../../hooks/useReportes'
import { getErrorMessage } from '../../lib/formatters'
import { exportToExcel, exportToPDF } from '../../lib/exporters'
import type { Producto } from '../../types'

type OrdenCol = 'diferencia' | 'stock_actual' | 'nombre'
type OrdenDir = 'asc' | 'desc'

const ESTADO_ML: Record<string, string> = {
  active: 'Activa',
  paused: 'Pausada',
  closed: 'Finalizada',
}

function nivelAlerta(p: Producto): 'danger' | 'warning' | 'info' {
  if (p.stock_actual === 0) return 'danger'
  if (p.stock_actual <= p.stock_minimo) return 'warning'
  return 'info'
}

function nivelLabel(nivel: ReturnType<typeof nivelAlerta>) {
  if (nivel === 'danger')  return 'Sin stock'
  if (nivel === 'warning') return 'Crítico'
  return 'Bajo'
}

export default function StockCritico() {
  const { data, isLoading, error } = useStockCritico()
  const [ordenCol, setOrdenCol] = useState<OrdenCol>('diferencia')
  const [ordenDir, setOrdenDir] = useState<OrdenDir>('asc')

  const productos = useMemo(() => {
    if (!data) return []
    return [...data].sort((a, b) => {
      let va: number | string, vb: number | string
      if (ordenCol === 'diferencia') {
        va = a.stock_actual - a.stock_minimo
        vb = b.stock_actual - b.stock_minimo
      } else if (ordenCol === 'stock_actual') {
        va = a.stock_actual; vb = b.stock_actual
      } else {
        va = a.nombre; vb = b.nombre
      }
      const cmp = typeof va === 'string' ? va.localeCompare(vb as string) : (va as number) - (vb as number)
      return ordenDir === 'asc' ? cmp : -cmp
    })
  }, [data, ordenCol, ordenDir])

  function toggleOrden(col: OrdenCol) {
    if (ordenCol === col) setOrdenDir((d) => d === 'asc' ? 'desc' : 'asc')
    else { setOrdenCol(col); setOrdenDir('asc') }
  }

  function sortIcon(col: OrdenCol) {
    if (ordenCol !== col) return null
    return ordenDir === 'asc' ? ' ↑' : ' ↓'
  }

  async function handleExcel() {
    try {
      await exportToExcel('stock-critico', [{
        name: 'Stock crítico',
        headers: ['SKU', 'Nombre', 'Categoría', 'Stock actual', 'Stock mínimo', 'Diferencia', 'Estado ML'],
        rows: productos.map((p) => [
          p.sku, p.nombre, p.categoria,
          p.stock_actual, p.stock_minimo,
          p.stock_actual - p.stock_minimo,
          p.ml_estado ? (ESTADO_ML[p.ml_estado] ?? p.ml_estado) : '—',
        ]),
      }])
    } catch (e) { console.error('Export Excel failed', e) }
  }

  async function handlePDF() {
    try {
      await exportToPDF({
        filename: 'stock-critico',
        title: 'Stock crítico',
        headers: ['SKU', 'Nombre', 'Categoría', 'Stock actual', 'Mínimo', 'Diferencia', 'Estado ML'],
        rows: productos.map((p) => [
          p.sku, p.nombre, p.categoria,
          p.stock_actual, p.stock_minimo,
          p.stock_actual - p.stock_minimo,
          p.ml_estado ? (ESTADO_ML[p.ml_estado] ?? p.ml_estado) : '—',
        ]),
      })
    } catch (e) { console.error('Export PDF failed', e) }
  }

  if (isLoading) return <div className="empty"><p className="muted small">Cargando stock...</p></div>
  if (error) return <div className="empty"><p className="muted small">{getErrorMessage(error)}</p></div>

  return (
    <div>
      <div className="row mb-4" style={{ justifyContent: 'space-between' }}>
        <div className="row gap-2">
          <AlertTriangle size={16} style={{ color: 'var(--danger)' }} />
          <span className="small fw-500">{productos.length} producto{productos.length !== 1 ? 's' : ''} bajo el mínimo</span>
        </div>
        <div className="row gap-2">
          <button className="btn btn-sm btn-default" onClick={handleExcel}><Download size={14} />Excel</button>
          <button className="btn btn-sm btn-default" onClick={handlePDF}><FileText size={14} />PDF</button>
        </div>
      </div>

      <div className="table-wrap">
        <table className="tbl">
          <thead>
            <tr>
              <th style={{ cursor: 'pointer' }} onClick={() => toggleOrden('nombre')}>SKU / Nombre{sortIcon('nombre')}</th>
              <th>Categoría</th>
              <th className="num" style={{ cursor: 'pointer' }} onClick={() => toggleOrden('stock_actual')}>Stock actual{sortIcon('stock_actual')}</th>
              <th className="num">Mínimo</th>
              <th className="num" style={{ cursor: 'pointer' }} onClick={() => toggleOrden('diferencia')}>Diferencia{sortIcon('diferencia')}</th>
              <th>Alerta</th>
              <th>Estado ML</th>
            </tr>
          </thead>
          <tbody>
            {productos.length === 0 && (
              <tr><td colSpan={7} style={{ textAlign: 'center', padding: 40, color: 'var(--text-3)' }}>No hay productos bajo el mínimo</td></tr>
            )}
            {productos.map((p) => {
              const nivel = nivelAlerta(p)
              return (
                <tr key={p.id}>
                  <td>
                    <div style={{ fontSize: 13 }}>{p.nombre}</div>
                    <div className="sku">{p.sku}</div>
                  </td>
                  <td className="small">{p.categoria}</td>
                  <td className="num">{p.stock_actual}</td>
                  <td className="num t-3">{p.stock_minimo}</td>
                  <td className="num" style={{ fontFamily: 'var(--font-mono)', color: nivel === 'danger' ? 'var(--danger)' : 'var(--warning)' }}>
                    {p.stock_actual - p.stock_minimo}
                  </td>
                  <td><span className={`badge ${nivel}`}><span className="dot" />{nivelLabel(nivel)}</span></td>
                  <td>
                    {p.ml_estado
                      ? <span className={`badge ${p.ml_estado === 'active' ? 'success' : p.ml_estado === 'paused' ? 'warning' : ''}`}>{ESTADO_ML[p.ml_estado]}</span>
                      : <span className="t-4 small">—</span>
                    }
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
