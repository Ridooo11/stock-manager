import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Download, Search, ArrowUp, AlertTriangle, X } from 'lucide-react'
import { useVentas, useAnularVenta } from '../hooks/useVentas'
import { useUI } from '../hooks/useUI'
import { formatARS, formatDateTime, getErrorMessage } from '../lib/formatters'
import type { Venta } from '../types'

type TabCanal = 'todos' | 'deposito' | 'mercadolibre'

const METODO_LABEL: Record<string, string> = {
  efectivo:         'Efectivo',
  tarjeta:          'Tarjeta',
  transferencia:    'Transferencia',
  cuenta_corriente: 'Cta. corriente',
}

// ── Modal: ver venta ──────────────────────────────────────────────────────────

function VerVentaModal({ venta, onClose, onAnular }: {
  venta: Venta
  onClose: () => void
  onAnular: (v: Venta) => void
}) {
  const ivaCalc = venta.total - venta.total / 1.21

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 620 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <p className="modal-title">Venta {venta.numero}</p>
            <p className="modal-desc">
              {formatDateTime(venta.creado_en)} · {venta.cliente ?? 'Mostrador'}
            </p>
          </div>
        </div>

        <div className="modal-body col gap-4">
          <div className="grid grid-3 gap-3">
            <div>
              <div className="tiny muted">Canal</div>
              <div className="small fw-500" style={{ marginTop: 2 }}>
                {venta.canal === 'deposito' ? 'Depósito' : 'MercadoLibre'}
              </div>
            </div>
            <div>
              <div className="tiny muted">Vendedor</div>
              <div className="small fw-500" style={{ marginTop: 2 }}>{venta.vendedor_nombre ?? '—'}</div>
            </div>
            <div>
              <div className="tiny muted">Método de pago</div>
              <div className="small fw-500" style={{ marginTop: 2 }}>
                {METODO_LABEL[venta.metodo_pago] ?? venta.metodo_pago}
              </div>
            </div>
          </div>

          <div className="divider" />

          <div>
            <p className="small fw-500 mb-2">Productos</p>
            {venta.items.length > 0 ? (
              <div className="table-wrap" style={{ borderRadius: 8 }}>
                <table className="tbl">
                  <thead>
                    <tr>
                      <th>Producto</th>
                      <th>SKU</th>
                      <th className="num">Cant.</th>
                      <th className="num">Precio unit.</th>
                      <th className="num">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {venta.items.map((it, i) => (
                      <tr key={i}>
                        <td>{it.producto_nombre}</td>
                        <td className="sku">{it.producto_sku}</td>
                        <td className="num">{it.cantidad}</td>
                        <td className="num">{formatARS(it.precio_unitario)}</td>
                        <td className="num fw-500">{formatARS(it.subtotal)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="small muted">Sin detalle disponible.</p>
            )}
          </div>

          <div className="col gap-1" style={{ alignSelf: 'flex-end', minWidth: 220 }}>
            <div className="row justify-between">
              <span className="small muted">Subtotal</span>
              <span className="mono small">{formatARS(venta.subtotal)}</span>
            </div>
            {venta.descuento > 0 && (
              <div className="row justify-between">
                <span className="small muted">Descuento ({venta.descuento}%)</span>
                <span className="mono small" style={{ color: 'var(--danger-text)' }}>
                  — {formatARS(venta.subtotal * venta.descuento / 100)}
                </span>
              </div>
            )}
            <div className="row justify-between">
              <span className="small muted">IVA incluido (21%)</span>
              <span className="mono small muted">{formatARS(ivaCalc)}</span>
            </div>
            <div className="divider" />
            <div className="row justify-between">
              <span className="fw-600">Total</span>
              <span className="mono fw-700" style={{ fontSize: 18 }}>{formatARS(venta.total)}</span>
            </div>
          </div>
        </div>

        <div className="modal-footer">
          {venta.estado === 'completada' && (
            <button
              className="btn btn-default"
              style={{ color: 'var(--danger-text)' }}
              onClick={() => { onClose(); onAnular(venta) }}
            >
              <X size={12} />Anular venta
            </button>
          )}
          <div className="spacer" />
          <button className="btn btn-default"><Download size={13} />Comprobante</button>
          <button className="btn btn-default" onClick={onClose}>Cerrar</button>
        </div>
      </div>
    </div>
  )
}

// ── Modal: anular ─────────────────────────────────────────────────────────────

function AnularModal({ venta, onClose }: { venta: Venta; onClose: () => void }) {
  const { pushToast } = useUI()
  const mutation = useAnularVenta()
  const [motivo, setMotivo] = useState('')

  async function confirm() {
    try {
      await mutation.mutateAsync({ id: venta.id, motivo })
      pushToast({ type: 'success', title: 'Venta anulada', body: `${venta.numero} · stock repuesto.` })
      onClose()
    } catch (e) {
      pushToast({ type: 'error', title: 'Error al anular', body: getErrorMessage(e) })
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-icon danger"><AlertTriangle size={16} /></div>
          <div>
            <p className="modal-title">¿Anular la venta {venta.numero}?</p>
            <p className="modal-desc">
              Se repondrá el stock de todos los productos vendidos. Esta acción no se puede revertir.
            </p>
          </div>
        </div>
        <div className="modal-body">
          <div className="field">
            <label className="field-label">Motivo de la anulación</label>
            <textarea
              className="textarea"
              rows={2}
              placeholder="Ej: error de carga, devolución del cliente..."
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
            />
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-default" onClick={onClose} disabled={mutation.isPending}>Cancelar</button>
          <button
            className="btn btn-danger"
            onClick={confirm}
            disabled={mutation.isPending || !motivo.trim()}
          >
            {mutation.isPending ? 'Anulando...' : 'Anular venta'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function VentasPage() {
  const navigate = useNavigate()
  const { data: ventas = [], isLoading, isError, error } = useVentas()

  const [tab, setTab] = useState<TabCanal>('todos')
  const [search, setSearch] = useState('')
  const [verVenta, setVerVenta] = useState<Venta | null>(null)
  const [anulando, setAnulando] = useState<Venta | null>(null)

  const filtered = useMemo(() => {
    let list = ventas
    if (tab !== 'todos') list = list.filter((v) => v.canal === tab)
    if (search) {
      const q = search.toLowerCase()
      list = list.filter(
        (v) =>
          (v.numero ?? '').toLowerCase().includes(q) ||
          (v.cliente ?? '').toLowerCase().includes(q) ||
          (v.vendedor_nombre ?? '').toLowerCase().includes(q)
      )
    }
    return list
  }, [ventas, tab, search])

  const completadas = filtered.filter((v) => v.estado === 'completada')
  const totalFiltrado  = completadas.reduce((s, v) => s + v.total, 0)
  const ticketPromedio = completadas.length > 0 ? totalFiltrado / completadas.length : 0
  const itemsTotal     = filtered.reduce((s, v) => s + v.items.length, 0)

  const counts = useMemo(() => ({
    todos:        ventas.length,
    deposito:     ventas.filter((v) => v.canal === 'deposito').length,
    mercadolibre: ventas.filter((v) => v.canal === 'mercadolibre').length,
  }), [ventas])

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Ventas</h1>
          <p className="page-subtitle">Registro de ventas del depósito y MercadoLibre</p>
        </div>
        <div className="row gap-2">
          <button className="btn btn-default"><Download size={13} />Exportar</button>
          <button className="btn btn-accent" onClick={() => navigate('/ventas/nueva')}>
            <Plus size={14} />Nueva venta <span className="kbd">N</span>
          </button>
        </div>
      </div>

      {isError && (
        <div className="banner danger mb-4" style={{ borderRadius: 8, border: '1px solid var(--danger-soft)' }}>
          <AlertTriangle size={14} />
          <span>
            <strong>Error al cargar ventas:</strong>{' '}
            {error instanceof Error ? error.message : 'Error desconocido'}
          </span>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-4 gap-3 mb-4">
        <div className="stat">
          <div className="stat-label">Total facturado</div>
          <div className="stat-value">{isLoading ? '—' : formatARS(totalFiltrado)}</div>
          <div className="stat-delta up"><ArrowUp size={11} /> período actual</div>
        </div>
        <div className="stat">
          <div className="stat-label">Cantidad de ventas</div>
          <div className="stat-value">{isLoading ? '—' : completadas.length}</div>
          <div className="stat-delta flat">
            {filtered.filter((v) => v.estado === 'anulada').length} anulada(s)
          </div>
        </div>
        <div className="stat">
          <div className="stat-label">Ticket promedio</div>
          <div className="stat-value">{isLoading ? '—' : formatARS(ticketPromedio)}</div>
          <div className="stat-delta flat">por venta completada</div>
        </div>
        <div className="stat">
          <div className="stat-label">Items vendidos</div>
          <div className="stat-value">{isLoading ? '—' : itemsTotal}</div>
          <div className="stat-delta flat">líneas de productos</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs">
        {([
          { key: 'todos',        label: 'Todas' },
          { key: 'deposito',     label: 'Depósito' },
          { key: 'mercadolibre', label: 'MercadoLibre' },
        ] as { key: TabCanal; label: string }[]).map(({ key, label }) => (
          <button
            key={key}
            className={`tab${tab === key ? ' active' : ''}`}
            onClick={() => { setTab(key); setSearch('') }}
          >
            {label}
            {counts[key] > 0 && <span className="count">{counts[key]}</span>}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="table-wrap">
        <div className="table-toolbar">
          <div className="input-group" style={{ width: 280 }}>
            <span className="prefix"><Search size={13} /></span>
            <input
              placeholder="Buscar venta o cliente..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {isLoading ? (
          <div className="empty"><p className="muted small">Cargando ventas...</p></div>
        ) : filtered.length === 0 ? (
          <div className="empty">
            <div className="empty-icon"><Search size={18} /></div>
            <p className="empty-title">Sin resultados</p>
            <p className="small muted">
              {ventas.length === 0 ? 'Aún no hay ventas registradas.' : 'Probá con otros filtros.'}
            </p>
          </div>
        ) : (
          <table className="tbl">
            <thead>
              <tr>
                <th>N°</th>
                <th>Fecha</th>
                <th>Cliente</th>
                <th>Canal</th>
                <th>Vendedor</th>
                <th>Método pago</th>
                <th className="num">Items</th>
                <th className="num">Total</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((v) => (
                <tr
                  key={v.id}
                  onClick={() => setVerVenta(v)}
                  style={{ cursor: 'pointer', opacity: v.estado === 'anulada' ? 0.5 : 1 }}
                >
                  <td className="sku">{v.numero}</td>
                  <td className="mono small t-3">{formatDateTime(v.creado_en)}</td>
                  <td>{v.cliente ?? 'Mostrador'}</td>
                  <td>
                    {v.canal === 'mercadolibre'
                      ? <span className="badge info"><span className="dot" />ML</span>
                      : <span className="badge"><span className="dot" />Depósito</span>}
                  </td>
                  <td className="small">{v.vendedor_nombre ?? '—'}</td>
                  <td className="small">{METODO_LABEL[v.metodo_pago] ?? v.metodo_pago}</td>
                  <td className="num">{v.items.length}</td>
                  <td className="num fw-600">{formatARS(v.total)}</td>
                  <td>
                    {v.estado === 'completada'
                      ? <span className="badge success"><span className="dot" />Completada</span>
                      : <span className="badge danger"><span className="dot" />Anulada</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <div className="table-footer">
          <span>{filtered.length} de {ventas.length} ventas</span>
          {totalFiltrado > 0 && (
            <div className="row gap-2">
              <span className="muted small">Total filtrado:</span>
              <span className="mono fw-600">{formatARS(totalFiltrado)}</span>
            </div>
          )}
        </div>
      </div>

      {verVenta && (
        <VerVentaModal
          venta={verVenta}
          onClose={() => setVerVenta(null)}
          onAnular={(v) => { setVerVenta(null); setAnulando(v) }}
        />
      )}

      {anulando && (
        <AnularModal
          venta={anulando}
          onClose={() => setAnulando(null)}
        />
      )}
    </div>
  )
}
