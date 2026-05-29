import { lazy, Suspense, useState } from 'react'
import type { Periodo } from '../hooks/useReportes'

const VentasPeriodo    = lazy(() => import('./reportes/VentasPeriodo'))
const StockCritico     = lazy(() => import('./reportes/StockCritico'))
const MovimientosStock = lazy(() => import('./reportes/MovimientosStock'))
const PerformanceML    = lazy(() => import('./reportes/PerformanceML'))

type Tab = 'ventas' | 'stock' | 'movimientos' | 'ml'
type PeriodoRapido = 'hoy' | 'semana' | 'mes' | 'custom'

function soloFecha(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}

function toInputDate(d: Date): string {
  return d.toISOString().slice(0, 10)
}

function getPeriodo(tipo: PeriodoRapido, custom: { desde: string; hasta: string }): Periodo {
  const hoy = soloFecha(new Date())
  if (tipo === 'hoy') return { desde: hoy, hasta: hoy }
  if (tipo === 'semana') {
    const lunes = new Date(hoy)
    const dow = hoy.getDay() || 7
    lunes.setDate(hoy.getDate() - dow + 1)
    return { desde: soloFecha(lunes), hasta: hoy }
  }
  if (tipo === 'mes') return { desde: new Date(hoy.getFullYear(), hoy.getMonth(), 1), hasta: hoy }
  return {
    desde: custom.desde ? new Date(custom.desde + 'T00:00:00') : hoy,
    hasta: custom.hasta ? new Date(custom.hasta + 'T00:00:00') : hoy,
  }
}

const TABS: { key: Tab; label: string }[] = [
  { key: 'ventas',      label: 'Ventas por período' },
  { key: 'stock',       label: 'Stock crítico' },
  { key: 'movimientos', label: 'Movimientos' },
  { key: 'ml',          label: 'MercadoLibre' },
]

const PERIODOS_RAPIDOS: { key: PeriodoRapido; label: string }[] = [
  { key: 'hoy',    label: 'Hoy' },
  { key: 'semana', label: 'Esta semana' },
  { key: 'mes',    label: 'Este mes' },
  { key: 'custom', label: 'Personalizado' },
]

const CON_PERIODO: Tab[] = ['ventas', 'ml']

export default function ReportesPage() {
  const [tab, setTab] = useState<Tab>('ventas')
  const [periodoRapido, setPeriodoRapido] = useState<PeriodoRapido>('mes')
  const [custom, setCustom] = useState({
    desde: toInputDate(new Date(new Date().getFullYear(), new Date().getMonth(), 1)),
    hasta: toInputDate(new Date()),
  })

  const periodo = getPeriodo(periodoRapido, custom)
  const mostrarPeriodo = CON_PERIODO.includes(tab)

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Reportes</h1>
        </div>
        {mostrarPeriodo && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {PERIODOS_RAPIDOS.map((p) => (
              <button
                key={p.key}
                className={`btn btn-sm ${periodoRapido === p.key ? 'btn-primary' : 'btn-default'}`}
                onClick={() => setPeriodoRapido(p.key)}
              >
                {p.label}
              </button>
            ))}
            {periodoRapido === 'custom' && (
              <>
                <input
                  type="date"
                  className="btn btn-sm btn-default"
                  value={custom.desde}
                  onChange={(e) => setCustom((c) => ({ ...c, desde: e.target.value }))}
                  style={{ fontFamily: 'inherit', cursor: 'pointer' }}
                />
                <span className="muted small">→</span>
                <input
                  type="date"
                  className="btn btn-sm btn-default"
                  value={custom.hasta}
                  onChange={(e) => setCustom((c) => ({ ...c, hasta: e.target.value }))}
                  style={{ fontFamily: 'inherit', cursor: 'pointer' }}
                />
              </>
            )}
          </div>
        )}
      </div>

      <div className="tabs">
        {TABS.map((t) => (
          <button key={t.key} className={`tab ${tab === t.key ? 'active' : ''}`} onClick={() => setTab(t.key)}>
            {t.label}
          </button>
        ))}
      </div>

      <Suspense fallback={<div style={{ padding: 40, textAlign: 'center', color: 'var(--text-3)' }}>Cargando...</div>}>
        {tab === 'ventas'      && <VentasPeriodo    periodo={periodo} />}
        {tab === 'stock'       && <StockCritico />}
        {tab === 'movimientos' && <MovimientosStock />}
        {tab === 'ml'          && <PerformanceML    periodo={periodo} />}
      </Suspense>
    </div>
  )
}
