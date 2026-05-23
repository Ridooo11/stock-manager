import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Download, Upload, Search, Package, AlertTriangle, ArrowDown, ArrowUp, Minus } from 'lucide-react'
import { useProductos } from '../hooks/useProductos'
import { useMovimientos, useCreateAjuste } from '../hooks/useMovimientos'
import { useUI } from '../hooks/useUI'
import { getErrorMessage } from '../lib/formatters'
import { formatARS, formatDateTime } from '../lib/formatters'
import type { Producto, TipoMovimiento } from '../types'

type Tab = 'alertas' | 'movimientos' | 'ajustes'

const TIPO_AJUSTE: { value: TipoMovimiento; label: string }[] = [
  { value: 'ajuste',     label: 'Ajuste por inventario físico' },
  { value: 'entrada',    label: 'Recepción de mercadería' },
  { value: 'devolucion', label: 'Devolución a proveedor' },
  { value: 'salida',     label: 'Producto dañado / merma' },
]

const TIPO_BADGE: Record<string, string> = {
  entrada:    'success',
  salida:     'info',
  ajuste:     'warning',
  venta:      'info',
  devolucion: 'warning',
}

const TIPO_LABEL: Record<string, string> = {
  entrada:    'Entrada',
  salida:     'Salida',
  ajuste:     'Ajuste',
  venta:      'Venta',
  devolucion: 'Devolución',
}

// ── Ajuste modal ──────────────────────────────────────────────────────────────

function AjusteModal({
  productos,
  preseleccionado,
  onClose,
  onSuccess,
}: {
  productos: Producto[]
  preseleccionado: Producto | null
  onClose: () => void
  onSuccess: () => void
}) {
  const { pushToast } = useUI()
  const mutation = useCreateAjuste()

  const [productoId, setProductoId] = useState(preseleccionado?.id ?? '')
  const [tipo, setTipo] = useState<TipoMovimiento>('ajuste')
  const [cantidad, setCantidad] = useState(0)
  const [motivo, setMotivo] = useState('')
  const [search, setSearch] = useState(
    preseleccionado ? `${preseleccionado.sku} — ${preseleccionado.nombre}` : ''
  )
  const [showList, setShowList] = useState(!preseleccionado)

  const productoSeleccionado = productos.find((p) => p.id === productoId) ?? null
  const stockResultante = productoSeleccionado ? productoSeleccionado.stock_actual + cantidad : null

  const filtered = useMemo(() => {
    if (!search || productoId) return []
    const q = search.toLowerCase()
    return productos.filter(
      (p) => p.nombre.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q)
    ).slice(0, 8)
  }, [search, productos, productoId])

  function selectProducto(p: Producto) {
    setProductoId(p.id)
    setSearch(`${p.sku} — ${p.nombre}`)
    setShowList(false)
  }

  function clearProducto() {
    setProductoId('')
    setSearch('')
    setShowList(true)
  }

  async function submit() {
    if (!productoId) return
    if (cantidad === 0) {
      pushToast({ type: 'warning', title: 'Cantidad no puede ser 0' })
      return
    }
    try {
      await mutation.mutateAsync({ producto_id: productoId, tipo, cantidad, motivo })
      pushToast({
        type: 'success',
        title: 'Ajuste registrado',
        body: `Stock actualizado: ${productoSeleccionado?.stock_actual} → ${stockResultante}`,
      })
      onSuccess()
    } catch (e) {
      pushToast({ type: 'error', title: 'Error al registrar', body: getErrorMessage(e) })
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 520 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-icon">
            <Package size={16} />
          </div>
          <div>
            <p className="modal-title">Nuevo ajuste de stock</p>
            <p className="modal-desc">
              Registra un movimiento auditable. Usá negativos para restar, positivos para sumar.
            </p>
          </div>
        </div>

        <div className="modal-body col gap-4" style={{ padding: '0 20px 4px', overflow: 'visible' }}>
          {/* Producto */}
          <div className="field" style={{ position: 'relative' }}>
            <label className="field-label">Producto</label>
            <div className="input-group">
              <span className="prefix"><Search size={13} /></span>
              <input
                value={search}
                onChange={(e) => { setSearch(e.target.value); setShowList(true); setProductoId('') }}
                onFocus={() => { if (!productoId) setShowList(true) }}
                placeholder="Buscar por SKU o nombre..."
                readOnly={!!productoId}
              />
              {productoId && (
                <button type="button" className="btn btn-icon btn-ghost btn-sm" onClick={clearProducto}>
                  <Minus size={11} />
                </button>
              )}
            </div>
            {showList && filtered.length > 0 && (
              <div style={{
                position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 50,
                background: 'var(--bg-elevated)', border: '1px solid var(--border)',
                borderRadius: 'var(--r-md)', boxShadow: 'var(--shadow-lg)', marginTop: 2,
              }}>
                {filtered.map((p) => (
                  <div
                    key={p.id}
                    style={{ padding: '8px 12px', cursor: 'pointer', fontSize: 13 }}
                    className="dash-hover-row"
                    onMouseDown={() => selectProducto(p)}
                  >
                    <span className="mono t-3" style={{ fontSize: 12 }}>{p.sku}</span>
                    <span style={{ marginLeft: 8 }}>{p.nombre}</span>
                    <span className="mono t-4" style={{ marginLeft: 'auto', fontSize: 12 }}>
                      {p.stock_actual} u.
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Tipo + Cantidad */}
          <div className="grid grid-2" style={{ gap: 12 }}>
            <div className="field">
              <label className="field-label">Tipo de ajuste</label>
              <select className="select" value={tipo} onChange={(e) => setTipo(e.target.value as TipoMovimiento)}>
                {TIPO_AJUSTE.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label className="field-label">Cantidad</label>
              <div className="input-group">
                <button
                  type="button"
                  className="btn btn-icon btn-ghost btn-sm"
                  onClick={() => setCantidad((c) => c - 1)}
                >
                  <Minus size={11} />
                </button>
                <input
                  type="number"
                  value={cantidad}
                  onChange={(e) => setCantidad(Number(e.target.value))}
                  style={{ textAlign: 'center', fontFamily: 'var(--font-mono)' }}
                />
                <button
                  type="button"
                  className="btn btn-icon btn-ghost btn-sm"
                  onClick={() => setCantidad((c) => c + 1)}
                >
                  <Plus size={11} />
                </button>
              </div>
              <div className="field-hint">Negativo resta stock, positivo suma.</div>
            </div>
          </div>

          {/* Motivo */}
          <div className="field">
            <label className="field-label">Motivo / observaciones</label>
            <textarea
              className="textarea"
              rows={2}
              placeholder="Ej: 2 unidades dañadas durante manipulación..."
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
            />
          </div>

          {/* Preview */}
          {productoSeleccionado && (
            <div className="col gap-2">
              <div style={{
                padding: '10px 14px', background: 'var(--bg-subtle)',
                borderRadius: 'var(--r-md)', display: 'flex', justifyContent: 'space-between',
              }}>
                <span className="small muted">Stock actual</span>
                <span className="mono fw-500">{productoSeleccionado.stock_actual} u.</span>
              </div>
              <div style={{
                padding: '10px 14px',
                background: (stockResultante ?? 0) < 0 ? 'var(--danger-soft)' : 'var(--accent-soft)',
                color: (stockResultante ?? 0) < 0 ? 'var(--danger-text)' : 'var(--accent-text)',
                borderRadius: 'var(--r-md)', display: 'flex', justifyContent: 'space-between',
              }}>
                <span className="small">Stock resultante</span>
                <span className="mono fw-700">{stockResultante} u.</span>
              </div>
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button className="btn btn-default" onClick={onClose} disabled={mutation.isPending}>Cancelar</button>
          <button
            className="btn btn-accent"
            onClick={submit}
            disabled={mutation.isPending || !productoId || cantidad === 0}
          >
            {mutation.isPending ? 'Registrando...' : 'Confirmar ajuste'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function StockPage() {
  const navigate = useNavigate()
  const { data: productos = [], isLoading: loadingProductos } = useProductos()
  const { data: movimientos = [], isLoading: loadingMov } = useMovimientos()

  const [tab, setTab] = useState<Tab>('alertas')
  const [ajusteOpen, setAjusteOpen] = useState(false)
  const [ajustePreseleccionado, setAjustePreseleccionado] = useState<Producto | null>(null)

  // Movimientos filters
  const [searchMov, setSearchMov] = useState('')
  const [filterTipo, setFilterTipo] = useState('')

  const alertas = useMemo(
    () => productos.filter((p) => p.stock_actual < p.stock_minimo),
    [productos]
  )

  const sinStock = useMemo(
    () => productos.filter((p) => p.stock_actual === 0).length,
    [productos]
  )

  const valorInventario = useMemo(
    () => productos.reduce((sum, p) => sum + p.costo * p.stock_actual, 0),
    [productos]
  )

  const unidadesTotal = useMemo(
    () => productos.reduce((sum, p) => sum + p.stock_actual, 0),
    [productos]
  )

  const movimientosFiltrados = useMemo(() => {
    let list = movimientos
    if (filterTipo) list = list.filter((m) => m.tipo === filterTipo)
    if (searchMov) {
      const q = searchMov.toLowerCase()
      list = list.filter(
        (m) =>
          (m.producto_sku ?? '').toLowerCase().includes(q) ||
          (m.motivo ?? '').toLowerCase().includes(q) ||
          (m.producto_nombre ?? '').toLowerCase().includes(q)
      )
    }
    return list
  }, [movimientos, filterTipo, searchMov])

  function openAjuste(preseleccionado: Producto | null = null) {
    setAjustePreseleccionado(preseleccionado)
    setAjusteOpen(true)
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Stock e inventario</h1>
          <p className="page-subtitle">Movimientos, ajustes y alertas de stock</p>
        </div>
        <div className="row gap-2">
          <button className="btn btn-default"><Download size={13} />Exportar</button>
          <button className="btn btn-default"><Upload size={13} />Recepción</button>
          <button className="btn btn-accent" onClick={() => openAjuste()}>
            <Plus size={14} />Nuevo ajuste
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-4 gap-3 mb-4">
        <div className="stat">
          <div className="stat-label">Valor total inventario</div>
          <div className="stat-value">{loadingProductos ? '—' : formatARS(valorInventario)}</div>
          <div className="stat-delta flat">{unidadesTotal} unidades</div>
        </div>
        <div className="stat">
          <div className="stat-label">Productos críticos</div>
          <div className="stat-value">{loadingProductos ? '—' : alertas.filter((p) => p.stock_actual > 0).length}</div>
          <div className="stat-delta" style={{ color: 'var(--warning-text)' }}>
            <AlertTriangle size={11} /> por debajo del mínimo
          </div>
        </div>
        <div className="stat">
          <div className="stat-label">Sin stock</div>
          <div className="stat-value">{loadingProductos ? '—' : sinStock}</div>
          <div className="stat-delta down">
            <ArrowDown size={11} /> requiere reposición
          </div>
        </div>
        <div className="stat">
          <div className="stat-label">Movimientos registrados</div>
          <div className="stat-value">{loadingMov ? '—' : movimientos.length}</div>
          <div className="stat-delta flat">total histórico</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs">
        {([
          { key: 'alertas',     label: 'Alertas de stock', count: alertas.length },
          { key: 'movimientos', label: 'Movimientos',      count: movimientos.length },
          { key: 'ajustes',     label: 'Ajustes',          count: 0 },
        ] as { key: Tab; label: string; count: number }[]).map(({ key, label, count }) => (
          <button
            key={key}
            className={`tab${tab === key ? ' active' : ''}`}
            onClick={() => setTab(key)}
          >
            {label}
            {count > 0 && <span className="count">{count}</span>}
          </button>
        ))}
      </div>

      {/* ── Tab: Alertas ── */}
      {tab === 'alertas' && (
        <div className="table-wrap">
          {alertas.length === 0 && !loadingProductos ? (
            <div className="empty">
              <div className="empty-icon"><AlertTriangle size={18} /></div>
              <p className="empty-title">Sin alertas de stock</p>
              <p className="small muted">Todos los productos están por encima del mínimo.</p>
            </div>
          ) : (
            <table className="tbl">
              <thead>
                <tr>
                  <th>Producto</th>
                  <th>SKU</th>
                  <th>Categoría</th>
                  <th>Ubicación</th>
                  <th className="num">Stock actual</th>
                  <th className="num">Mínimo</th>
                  <th>Cobertura</th>
                  <th style={{ width: 90 }} />
                </tr>
              </thead>
              <tbody>
                {alertas.map((p) => {
                  const pct = p.stock_minimo > 0
                    ? Math.min(100, Math.round((p.stock_actual / p.stock_minimo) * 100))
                    : 0
                  return (
                    <tr key={p.id} onClick={() => navigate(`/productos/${p.id}`)} style={{ cursor: 'pointer' }}>
                      <td style={{ fontWeight: 500 }}>{p.nombre}</td>
                      <td className="sku">{p.sku}</td>
                      <td><span className="tag">{p.categoria}</span></td>
                      <td className="mono small t-3">{p.ubicacion ?? '—'}</td>
                      <td className="num">
                        <span className={`badge ${p.stock_actual === 0 ? 'danger' : 'warning'}`}>
                          <span className="dot" />{p.stock_actual} u.
                        </span>
                      </td>
                      <td className="num t-3">{p.stock_minimo} u.</td>
                      <td style={{ width: 180 }} onClick={(e) => e.stopPropagation()}>
                        <div className={`bar ${p.stock_actual === 0 ? 'danger' : 'warning'}`}>
                          <div style={{ width: `${pct}%` }} />
                        </div>
                        <div className="tiny muted mono mt-1">{pct}% del mínimo</div>
                      </td>
                      <td onClick={(e) => e.stopPropagation()}>
                        <button
                          className="btn btn-default btn-sm"
                          onClick={() => openAjuste(p)}
                        >
                          <ArrowUp size={11} />Reponer
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* ── Tab: Movimientos ── */}
      {tab === 'movimientos' && (
        <div className="table-wrap">
          <div className="table-toolbar">
            <div className="input-group" style={{ width: 280 }}>
              <span className="prefix"><Search size={13} /></span>
              <input
                placeholder="Buscar por SKU o motivo..."
                value={searchMov}
                onChange={(e) => setSearchMov(e.target.value)}
              />
            </div>
            <select
              className="select"
              style={{ height: 34 }}
              value={filterTipo}
              onChange={(e) => setFilterTipo(e.target.value)}
            >
              <option value="">Todos los tipos</option>
              <option value="entrada">Entradas</option>
              <option value="salida">Salidas</option>
              <option value="ajuste">Ajustes</option>
              <option value="venta">Ventas</option>
              <option value="devolucion">Devoluciones</option>
            </select>
          </div>

          {loadingMov ? (
            <div className="empty"><p className="muted small">Cargando movimientos...</p></div>
          ) : movimientosFiltrados.length === 0 ? (
            <div className="empty">
              <div className="empty-icon"><Search size={18} /></div>
              <p className="empty-title">Sin resultados</p>
              <p className="small muted">Probá con otros filtros.</p>
            </div>
          ) : (
            <table className="tbl">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>ID</th>
                  <th>Tipo</th>
                  <th>Motivo</th>
                  <th>SKU</th>
                  <th>Usuario</th>
                  <th className="num">Cant.</th>
                  <th className="num">Stock final</th>
                </tr>
              </thead>
              <tbody>
                {movimientosFiltrados.map((m) => (
                  <tr key={m.id}>
                    <td className="mono small t-3">{formatDateTime(m.creado_en)}</td>
                    <td className="mono small t-4">{m.id.slice(0, 8)}</td>
                    <td>
                      <span className={`badge ${TIPO_BADGE[m.tipo] ?? ''}`}>
                        <span className="dot" />{TIPO_LABEL[m.tipo] ?? m.tipo}
                      </span>
                    </td>
                    <td className="small">{m.motivo ?? '—'}</td>
                    <td className="sku">{m.producto_sku ?? '—'}</td>
                    <td className="small">{m.usuario_nombre ?? '—'}</td>
                    <td
                      className="num mono fw-600"
                      style={{ color: m.cantidad >= 0 ? 'var(--success)' : 'var(--danger)' }}
                    >
                      {m.cantidad > 0 ? `+${m.cantidad}` : m.cantidad}
                    </td>
                    <td className="num mono">{m.stock_final}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <div className="table-footer">
            <span>{movimientosFiltrados.length} de {movimientos.length} movimientos</span>
          </div>
        </div>
      )}

      {/* ── Tab: Ajustes ── */}
      {tab === 'ajustes' && (
        <div className="card">
          <div className="empty">
            <div className="empty-icon"><Package size={20} /></div>
            <p className="empty-title">Registrá un ajuste de stock</p>
            <p className="small muted" style={{ maxWidth: 320, textAlign: 'center' }}>
              Los ajustes registran un movimiento auditable con trazabilidad completa.
            </p>
            <button className="btn btn-accent mt-3" onClick={() => openAjuste()}>
              <Plus size={14} />Nuevo ajuste
            </button>
          </div>
        </div>
      )}

      {/* Modal */}
      {ajusteOpen && (
        <AjusteModal
          productos={productos}
          preseleccionado={ajustePreseleccionado}
          onClose={() => setAjusteOpen(false)}
          onSuccess={() => setAjusteOpen(false)}
        />
      )}
    </div>
  )
}
