import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowLeft, Search, ShoppingCart, Check, AlertTriangle,
  Users, Plus, Minus, X, Info,
} from 'lucide-react'
import { useProductos } from '../hooks/useProductos'
import { useCreateVenta } from '../hooks/useVentas'
import { useUI } from '../hooks/useUI'
import { formatARS, formatDateTime, getErrorMessage } from '../lib/formatters'
import type { MetodoPago, Producto } from '../types'

type CartItem = {
  producto: Producto
  cantidad: number
}

const METODOS: { value: MetodoPago; label: string }[] = [
  { value: 'efectivo',         label: 'Efectivo' },
  { value: 'tarjeta',          label: 'Tarjeta' },
  { value: 'transferencia',    label: 'Transferencia' },
  { value: 'cuenta_corriente', label: 'Cta. corriente' },
]

export default function VentaNuevaPage() {
  const navigate = useNavigate()
  const { pushToast } = useUI()
  const { data: productos = [] } = useProductos()
  const createMutation = useCreateVenta()

  const [cart, setCart] = useState<CartItem[]>([])
  const [search, setSearch] = useState('')
  const [cliente, setCliente] = useState('Mostrador')
  const [metodoPago, setMetodoPago] = useState<MetodoPago>('efectivo')
  const [descuento, setDescuento] = useState(0)
  const [confirmarOpen, setConfirmarOpen] = useState(false)
  const [stockWarn, setStockWarn] = useState<Producto | null>(null)
  const searchRef = useRef<HTMLInputElement>(null)

  // F2 → focus búsqueda
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'F2') { e.preventDefault(); searchRef.current?.focus() }
      if (e.key === 'Escape') navigate('/ventas')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [navigate])

  const resultados = useMemo(() => {
    if (!search) return []
    const q = search.toLowerCase()
    return productos.filter(
      (p) => p.nombre.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q)
    ).slice(0, 7)
  }, [search, productos])

  function addProducto(p: Producto) {
    setSearch('')
    searchRef.current?.focus()
    const existing = cart.find((it) => it.producto.id === p.id)
    if (existing) {
      const next = existing.cantidad + 1
      if (next > p.stock_actual) { setStockWarn(p); return }
      setCart(cart.map((it) => it.producto.id === p.id ? { ...it, cantidad: next } : it))
    } else {
      if (p.stock_actual === 0) { setStockWarn(p); return }
      setCart([...cart, { producto: p, cantidad: 1 }])
    }
  }

  function updateCantidad(productoId: string, delta: number) {
    setCart((prev) =>
      prev.map((it) => {
        if (it.producto.id !== productoId) return it
        const next = it.cantidad + delta
        if (next < 1) return it
        if (next > it.producto.stock_actual) { setStockWarn(it.producto); return it }
        return { ...it, cantidad: next }
      })
    )
  }

  function removeItem(productoId: string) {
    setCart((prev) => prev.filter((it) => it.producto.id !== productoId))
  }

  const subtotal = cart.reduce((s, it) => s + it.producto.precio * it.cantidad, 0)
  const descMonto = subtotal * (descuento / 100)
  const total = subtotal - descMonto
  const ivaCalc = total - total / 1.21
  const unidadesTotal = cart.reduce((s, it) => s + it.cantidad, 0)

  async function confirmar() {
    try {
      const venta = await createMutation.mutateAsync({
        cliente,
        metodo_pago: metodoPago,
        descuento,
        items: cart.map((it) => ({
          producto_id:    it.producto.id,
          cantidad:       it.cantidad,
          precio_unitario: it.producto.precio,
        })),
      })
      pushToast({
        type: 'success',
        title: 'Venta registrada',
        body: `${venta.numero} · ${formatARS(total)} · stock actualizado`,
      })
      navigate('/ventas')
    } catch (e) {
      pushToast({ type: 'error', title: 'Error al registrar', body: getErrorMessage(e) })
    }
  }

  const now = new Date().toISOString()

  return (
    <div className="page">
      {/* Header */}
      <div className="page-header">
        <div>
          <button className="btn btn-ghost btn-sm" onClick={() => navigate('/ventas')} style={{ marginBottom: 6 }}>
            <ArrowLeft size={13} />Ventas
          </button>
          <h1 className="page-title">Nueva venta</h1>
          <p className="page-subtitle">Venta directa desde depósito · {formatDateTime(now)}</p>
        </div>
      </div>

      {/* Layout 1.7fr + 1fr */}
      <div className="grid gap-4" style={{ gridTemplateColumns: '1.7fr 1fr', alignItems: 'start' }}>

        {/* Columna izquierda */}
        <div className="col gap-4">

          {/* Buscador — overflow visible para que el dropdown salga de la card */}
          <div className="card" style={{ overflow: 'visible' }}>
            <div className="card-body" style={{ padding: 16 }}>
              <div className="field" style={{ position: 'relative' }}>
                <label className="field-label">Agregar producto</label>
                <div className="input-group" style={{ height: 40 }}>
                  <span className="prefix"><Search size={15} /></span>
                  <input
                    ref={searchRef}
                    style={{ fontSize: 14 }}
                    placeholder="Escaneá un código de barras o buscá por SKU / nombre..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    autoFocus
                  />
                  <span className="kbd" style={{ marginRight: 8 }}>F2</span>
                </div>
                {resultados.length > 0 && (
                  <div style={{
                    position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 50,
                    background: 'var(--bg-elevated)', border: '1px solid var(--border)',
                    borderRadius: 'var(--r-md)', boxShadow: 'var(--shadow-lg)',
                    marginTop: 4, padding: 4, maxHeight: 320, overflowY: 'auto',
                  }}>
                    {resultados.map((p) => (
                      <div
                        key={p.id}
                        className="dash-hover-row"
                        style={{ gap: 10 }}
                        onMouseDown={() => addProducto(p)}
                      >
                        <div className="img-ph" style={{ width: 28, height: 28, flexShrink: 0 }} />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div className="small fw-500" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {p.nombre}
                          </div>
                          <div className="tiny muted mono">
                            {p.sku} · {p.stock_actual} u. disponibles
                            {p.stock_actual === 0 && <span style={{ color: 'var(--danger-text)' }}> · sin stock</span>}
                          </div>
                        </div>
                        <span className="mono small fw-500">{formatARS(p.precio)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Carrito */}
          <div className="card">
            <div className="card-header">
              <p className="card-title">
                Carrito
                {cart.length > 0 && (
                  <span className="count" style={{ marginLeft: 6 }}>{cart.length}</span>
                )}
              </p>
              {cart.length > 0 && (
                <button
                  className="btn btn-ghost btn-sm"
                  style={{ color: 'var(--danger-text)' }}
                  onClick={() => setCart([])}
                >
                  Vaciar
                </button>
              )}
            </div>

            {cart.length === 0 ? (
              <div className="empty">
                <div className="empty-icon"><ShoppingCart size={20} /></div>
                <p className="empty-title">Carrito vacío</p>
                <p className="small muted">Buscá productos arriba o escaneá su código de barras.</p>
              </div>
            ) : (
              <table className="tbl">
                <thead>
                  <tr>
                    <th>Producto</th>
                    <th className="num">Precio unit.</th>
                    <th style={{ width: 130 }}>Cantidad</th>
                    <th className="num">Subtotal</th>
                    <th style={{ width: 32 }} />
                  </tr>
                </thead>
                <tbody>
                  {cart.map(({ producto, cantidad }) => (
                    <tr key={producto.id}>
                      <td>
                        <div className="row gap-2">
                          <div className="img-ph" style={{ width: 26, height: 26, flexShrink: 0 }} />
                          <div>
                            <div className="fw-500" style={{ fontSize: 13 }}>{producto.nombre}</div>
                            <div className="tiny muted mono">{producto.sku} · stock {producto.stock_actual}</div>
                          </div>
                        </div>
                      </td>
                      <td className="num">{formatARS(producto.precio)}</td>
                      <td>
                        <div className="row gap-1" style={{ justifyContent: 'center' }}>
                          <button
                            className="btn btn-icon btn-ghost btn-sm"
                            onClick={() => updateCantidad(producto.id, -1)}
                          >
                            <Minus size={11} />
                          </button>
                          <input
                            className="input"
                            style={{ width: 46, height: 26, textAlign: 'center', fontFamily: 'var(--font-mono)' }}
                            value={cantidad}
                            readOnly
                          />
                          <button
                            className="btn btn-icon btn-ghost btn-sm"
                            onClick={() => updateCantidad(producto.id, 1)}
                          >
                            <Plus size={11} />
                          </button>
                        </div>
                      </td>
                      <td className="num fw-600">{formatARS(producto.precio * cantidad)}</td>
                      <td>
                        <button
                          className="btn btn-icon btn-ghost btn-sm"
                          style={{ color: 'var(--text-4)' }}
                          onClick={() => removeItem(producto.id)}
                        >
                          <X size={12} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Columna derecha */}
        <div className="col gap-4">

          {/* Cliente + Pago */}
          <div className="card">
            <div className="card-header"><p className="card-title">Cliente y forma de pago</p></div>
            <div className="card-body col gap-3">
              <div className="field">
                <label className="field-label">Cliente</label>
                <div className="input-group">
                  <span className="prefix"><Users size={13} /></span>
                  <input
                    value={cliente}
                    onChange={(e) => setCliente(e.target.value)}
                    placeholder="Mostrador / Nombre del cliente"
                  />
                </div>
              </div>

              <div className="field">
                <label className="field-label">Método de pago</label>
                <div className="grid grid-2 gap-2">
                  {METODOS.map((m) => (
                    <button
                      key={m.value}
                      className={`btn ${metodoPago === m.value ? 'btn-accent' : 'btn-default'}`}
                      style={{ height: 36, gap: 6 }}
                      onClick={() => setMetodoPago(m.value)}
                    >
                      {metodoPago === m.value && <Check size={12} />}
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="field">
                <label className="field-label">Descuento</label>
                <div className="input-group">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={descuento}
                    onChange={(e) => setDescuento(Math.min(100, Math.max(0, Number(e.target.value))))}
                    style={{ fontFamily: 'var(--font-mono)' }}
                  />
                  <span className="suffix">%</span>
                </div>
              </div>
            </div>
          </div>

          {/* Resumen */}
          <div className="card">
            <div className="card-header"><p className="card-title">Resumen</p></div>
            <div className="card-body col gap-2">
              <div className="row justify-between">
                <span className="small muted">Subtotal</span>
                <span className="mono">{formatARS(subtotal)}</span>
              </div>
              {descuento > 0 && (
                <div className="row justify-between">
                  <span className="small muted">Descuento ({descuento}%)</span>
                  <span className="mono" style={{ color: 'var(--danger-text)' }}>— {formatARS(descMonto)}</span>
                </div>
              )}
              <div className="row justify-between">
                <span className="small muted">IVA incluido (21%)</span>
                <span className="mono muted small">{formatARS(ivaCalc)}</span>
              </div>
              <div className="divider mt-1 mb-1" />
              <div className="row justify-between">
                <span style={{ fontSize: 15, fontWeight: 600 }}>Total a cobrar</span>
                <span className="mono" style={{ fontSize: 24, fontWeight: 700, letterSpacing: '-0.02em' }}>
                  {formatARS(total)}
                </span>
              </div>

              <button
                className="btn btn-accent btn-lg w-full mt-3"
                disabled={cart.length === 0}
                onClick={() => setConfirmarOpen(true)}
              >
                <Check size={14} />Confirmar venta <span className="kbd">↵</span>
              </button>
              <button className="btn btn-ghost w-full" onClick={() => navigate('/ventas')}>
                Cancelar
              </button>
            </div>
          </div>

          {/* Atajos */}
          <div style={{
            padding: 12, background: 'var(--info-soft)', color: 'var(--info-text)',
            borderRadius: 8, fontSize: 12, display: 'flex', gap: 8,
          }}>
            <Info size={14} style={{ marginTop: 1, flexShrink: 0 }} />
            <div>
              <div className="fw-500">Atajos útiles</div>
              <div style={{ opacity: 0.85, marginTop: 4, lineHeight: 1.6 }}>
                <span className="kbd">F2</span> Buscar ·{' '}
                <span className="kbd">↵</span> Confirmar ·{' '}
                <span className="kbd">Esc</span> Cancelar
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modal: confirmar */}
      {confirmarOpen && (
        <div className="modal-backdrop" onClick={() => setConfirmarOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <p className="modal-title">Confirmar venta</p>
                <p className="modal-desc">Total a cobrar: {formatARS(total)} en {METODOS.find((m) => m.value === metodoPago)?.label}</p>
              </div>
            </div>
            <div className="modal-body col gap-3">
              <div style={{ padding: 12, background: 'var(--bg-subtle)', borderRadius: 6, fontSize: 12.5 }}>
                <div className="row justify-between mb-1">
                  <span className="muted">Cliente</span>
                  <span className="fw-500">{cliente || 'Mostrador'}</span>
                </div>
                <div className="row justify-between mb-1">
                  <span className="muted">Items</span>
                  <span className="fw-500">{cart.length} productos · {unidadesTotal} unid.</span>
                </div>
                <div className="row justify-between">
                  <span className="muted">Método de pago</span>
                  <span className="fw-500">{METODOS.find((m) => m.value === metodoPago)?.label}</span>
                </div>
              </div>
              <div style={{
                padding: 12, background: 'var(--warning-soft)', color: 'var(--warning-text)',
                borderRadius: 6, fontSize: 12.5, display: 'flex', gap: 8,
              }}>
                <AlertTriangle size={14} style={{ marginTop: 1, flexShrink: 0 }} />
                <span>
                  El stock se descontará automáticamente y se sincronizará con MercadoLibre
                  para los productos vinculados.
                </span>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-default" onClick={() => setConfirmarOpen(false)} disabled={createMutation.isPending}>
                Volver al carrito
              </button>
              <button
                className="btn btn-accent"
                onClick={confirmar}
                disabled={createMutation.isPending}
              >
                {createMutation.isPending ? 'Registrando...' : <><Check size={13} />Confirmar y emitir comprobante</>}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: sin stock */}
      {stockWarn && (
        <div className="modal-backdrop" onClick={() => setStockWarn(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-icon warning"><AlertTriangle size={16} /></div>
              <div>
                <p className="modal-title">Stock insuficiente</p>
                <p className="modal-desc">
                  {stockWarn.nombre} solo tiene {stockWarn.stock_actual} unidades disponibles.
                </p>
              </div>
            </div>
            <div className="modal-body">
              <p style={{ fontSize: 13, color: 'var(--text-2)' }}>
                No podés vender más unidades de las que hay en depósito. Si necesitás continuar,
                registrá primero una recepción en el módulo de Stock.
              </p>
            </div>
            <div className="modal-footer">
              <button className="btn btn-accent" onClick={() => setStockWarn(null)}>Entendido</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
