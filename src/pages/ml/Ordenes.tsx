import { useState } from 'react'
import { Search, RefreshCw, AlertTriangle } from 'lucide-react'
import { useMLOrdenes } from '../../hooks/useML'
import { formatARS, formatDateTime } from '../../lib/formatters'

const ESTADO_LABEL: Record<string, string> = {
  pending:        'Pendiente',
  paid:           'Pagada',
  ready_to_ship:  'Para enviar',
  shipped:        'Enviada',
  delivered:      'Entregada',
  cancelled:      'Cancelada',
}

const ESTADO_BADGE: Record<string, string> = {
  pending:       'warning',
  paid:          'info',
  ready_to_ship: 'info',
  shipped:       'success',
  delivered:     'success',
  cancelled:     'danger',
}

export default function MLOrdenesPage() {
  const { data: ordenes = [], isLoading, isError, error, refetch } = useMLOrdenes()
  const [search, setSearch] = useState('')

  const filtered = search
    ? ordenes.filter((o) =>
        o.buyer.nickname.toLowerCase().includes(search.toLowerCase()) ||
        String(o.id).includes(search)
      )
    : ordenes

  const totalVentas = ordenes
    .filter((o) => o.status !== 'cancelled')
    .reduce((s, o) => s + o.total_amount, 0)

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Órdenes</h1>
          <p className="page-subtitle">Ventas recientes de MercadoLibre</p>
        </div>
        <button className="btn btn-default" onClick={() => refetch()}>
          <RefreshCw size={13} />Actualizar
        </button>
      </div>

      {isError && (
        <div className="banner danger mb-4" style={{ borderRadius: 8 }}>
          <AlertTriangle size={14} />
          <span><strong>Error:</strong> {error instanceof Error ? error.message : 'Error desconocido'}</span>
        </div>
      )}

      <div className="grid grid-3 gap-3 mb-4">
        <div className="stat">
          <div className="stat-label">Total órdenes</div>
          <div className="stat-value">{isLoading ? '—' : ordenes.length}</div>
        </div>
        <div className="stat">
          <div className="stat-label">Facturado</div>
          <div className="stat-value">{isLoading ? '—' : formatARS(totalVentas)}</div>
        </div>
        <div className="stat">
          <div className="stat-label">Para enviar</div>
          <div className="stat-value">
            {isLoading ? '—' : ordenes.filter((o) => o.status === 'ready_to_ship').length}
          </div>
        </div>
      </div>

      <div className="table-wrap">
        <div className="table-toolbar">
          <div className="input-group" style={{ width: 280 }}>
            <span className="prefix"><Search size={13} /></span>
            <input
              placeholder="Buscar comprador u orden..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {isLoading ? (
          <div className="empty"><p className="muted small">Cargando órdenes...</p></div>
        ) : filtered.length === 0 ? (
          <div className="empty">
            <p className="empty-title">Sin órdenes</p>
            <p className="small muted">
              {ordenes.length === 0 ? 'No hay órdenes en tu cuenta ML.' : 'Sin resultados.'}
            </p>
          </div>
        ) : (
          <table className="tbl">
            <thead>
              <tr>
                <th>ID Orden</th>
                <th>Fecha</th>
                <th>Comprador</th>
                <th>Productos</th>
                <th className="num">Total</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((orden) => (
                <tr key={orden.id}>
                  <td className="sku">{orden.id}</td>
                  <td className="mono small t-3">{formatDateTime(orden.date_created)}</td>
                  <td className="fw-500">{orden.buyer.nickname}</td>
                  <td className="small">
                    {orden.order_items.map((oi, i) => (
                      <span key={i}>
                        {i > 0 && ', '}
                        {oi.item.title} ×{oi.quantity}
                      </span>
                    ))}
                  </td>
                  <td className="num fw-600">{formatARS(orden.total_amount)}</td>
                  <td>
                    <span className={`badge ${ESTADO_BADGE[orden.status] ?? ''}`}>
                      <span className="dot" />{ESTADO_LABEL[orden.status] ?? orden.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <div className="table-footer">
          <span>{filtered.length} de {ordenes.length} órdenes</span>
        </div>
      </div>
    </div>
  )
}
