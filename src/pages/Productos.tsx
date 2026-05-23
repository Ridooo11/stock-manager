import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Search, Download, Upload, MoreHorizontal, Trash2, Tag, RefreshCw } from 'lucide-react'
import { useProductos, useDeleteProducto } from '../hooks/useProductos'
import { formatARS } from '../lib/formatters'
import { useUI } from '../hooks/useUI'
import type { Producto } from '../types'

type Tab = 'todos' | 'critico' | 'sin_stock' | 'ml_pausados' | 'sin_vincular'

function StockBadge({ p }: { p: Producto }) {
  if (p.stock_actual === 0)
    return <span className="badge danger"><span className="dot" />0</span>
  if (p.stock_actual < p.stock_minimo)
    return <span className="badge warning"><span className="dot" />{p.stock_actual}</span>
  return <span className="mono" style={{ fontSize: 12 }}>{p.stock_actual}</span>
}

function MLBadge({ p }: { p: Producto }) {
  if (!p.ml_item_id)
    return <span className="t-4 small">— sin vincular</span>
  if (p.ml_estado === 'active')
    return <span className="badge success"><span className="dot" />Activo</span>
  if (p.ml_estado === 'paused')
    return <span className="badge warning"><span className="dot" />Pausado</span>
  return <span className="badge"><span className="dot" />Cerrado</span>
}

function DeleteModal({ productos, onConfirm, onClose, loading }: {
  productos: Producto[]
  onConfirm: () => void
  onClose: () => void
  loading: boolean
}) {
  const hasML = productos.some((p) => p.ml_item_id)
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-icon danger"><Trash2 size={16} /></div>
          <div>
            <p className="modal-title">
              ¿Eliminar {productos.length === 1 ? `"${productos[0].nombre}"` : `${productos.length} productos`}?
            </p>
            <p className="modal-desc">
              Esta acción no se puede deshacer.
              {hasML && ' Los productos vinculados a MercadoLibre serán desvinculados.'}
            </p>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-default" onClick={onClose} disabled={loading}>Cancelar</button>
          <button className="btn btn-danger" onClick={onConfirm} disabled={loading}>
            {loading ? 'Eliminando...' : 'Eliminar'}
          </button>
        </div>
      </div>
    </div>
  )
}

const TABS: { key: Tab; label: string }[] = [
  { key: 'todos',        label: 'Todos' },
  { key: 'critico',      label: 'Stock crítico' },
  { key: 'sin_stock',    label: 'Sin stock' },
  { key: 'ml_pausados',  label: 'ML pausados' },
  { key: 'sin_vincular', label: 'Sin vincular a ML' },
]

export default function ProductosPage() {
  const navigate = useNavigate()
  const { pushToast } = useUI()
  const { data: productos = [], isLoading } = useProductos()
  const deleteMutation = useDeleteProducto()

  const [tab, setTab] = useState<Tab>('todos')
  const [search, setSearch] = useState('')
  const [categoria, setCategoria] = useState('')
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [deleteTargets, setDeleteTargets] = useState<Producto[] | null>(null)

  const categorias = useMemo(
    () => [...new Set(productos.map((p) => p.categoria))].sort(),
    [productos]
  )

  const counts = useMemo(() => ({
    todos:        productos.length,
    critico:      productos.filter((p) => p.stock_actual > 0 && p.stock_actual < p.stock_minimo).length,
    sin_stock:    productos.filter((p) => p.stock_actual === 0).length,
    ml_pausados:  productos.filter((p) => p.ml_estado === 'paused').length,
    sin_vincular: productos.filter((p) => !p.ml_item_id).length,
  }), [productos])

  const filtered = useMemo(() => {
    let list = productos
    if (tab === 'critico')      list = list.filter((p) => p.stock_actual > 0 && p.stock_actual < p.stock_minimo)
    if (tab === 'sin_stock')    list = list.filter((p) => p.stock_actual === 0)
    if (tab === 'ml_pausados')  list = list.filter((p) => p.ml_estado === 'paused')
    if (tab === 'sin_vincular') list = list.filter((p) => !p.ml_item_id)
    if (categoria) list = list.filter((p) => p.categoria === categoria)
    if (search) {
      const q = search.toLowerCase()
      list = list.filter((p) => p.nombre.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q))
    }
    return list
  }, [productos, tab, search, categoria])

  const allChecked = filtered.length > 0 && filtered.every((p) => selected.has(p.id))

  function toggleAll() {
    setSelected(allChecked ? new Set() : new Set(filtered.map((p) => p.id)))
  }

  function toggleOne(id: string) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) { next.delete(id) } else { next.add(id) }
      return next
    })
  }

  async function confirmDelete() {
    if (!deleteTargets) return
    try {
      await Promise.all(deleteTargets.map((p) => deleteMutation.mutateAsync(p.id)))
      pushToast({
        type: 'success',
        title: deleteTargets.length === 1
          ? 'Producto eliminado'
          : `${deleteTargets.length} productos eliminados`,
      })
      setSelected(new Set())
    } catch {
      pushToast({ type: 'error', title: 'Error al eliminar', body: 'Intentá de nuevo.' })
    } finally {
      setDeleteTargets(null)
    }
  }

  const hasBulk = selected.size > 0
  const selectedProducts = filtered.filter((p) => selected.has(p.id))

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Productos</h1>
          <p className="page-subtitle">{productos.length} productos en el catálogo</p>
        </div>
        <div className="row gap-2">
          <button className="btn btn-default"><Upload size={13} />Importar CSV</button>
          <button className="btn btn-default"><Download size={13} />Exportar</button>
          <button className="btn btn-accent" onClick={() => navigate('/productos/nuevo')}>
            <Plus size={14} />Nuevo producto
          </button>
        </div>
      </div>

      <div className="tabs">
        {TABS.map(({ key, label }) => (
          <button
            key={key}
            className={`tab${tab === key ? ' active' : ''}`}
            onClick={() => { setTab(key); setSelected(new Set()) }}
          >
            {label}
            {counts[key] > 0 && <span className="count">{counts[key]}</span>}
          </button>
        ))}
      </div>

      <div className="table-wrap">
        <div className="table-toolbar">
          {hasBulk ? (
            <>
              <span className="small fw-500">{selected.size} seleccionados</span>
              <div className="spacer" />
              <button className="btn btn-default btn-sm"><Tag size={12} />Editar precios</button>
              <button className="btn btn-default btn-sm"><RefreshCw size={12} />Sincronizar ML</button>
              <button className="btn btn-danger btn-sm" onClick={() => setDeleteTargets(selectedProducts)}>
                <Trash2 size={12} />Eliminar
              </button>
            </>
          ) : (
            <>
              <div className="input-group" style={{ width: 240 }}>
                <span className="prefix"><Search size={13} /></span>
                <input
                  type="text"
                  placeholder="Buscar por nombre o SKU..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <select
                className="select"
                style={{ height: 34, width: 160 }}
                value={categoria}
                onChange={(e) => setCategoria(e.target.value)}
              >
                <option value="">Todas las categorías</option>
                {categorias.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </>
          )}
        </div>

        <table className="tbl">
          <thead>
            <tr>
              <th style={{ width: 36 }}>
                <input type="checkbox" className="checkbox" checked={allChecked} onChange={toggleAll} />
              </th>
              <th>Producto</th>
              <th>SKU</th>
              <th>Categoría</th>
              <th className="num">Costo</th>
              <th className="num">Precio</th>
              <th className="num">Stock</th>
              <th>Estado ML</th>
              <th style={{ width: 40 }} />
            </tr>
          </thead>
          <tbody>
            {isLoading && (
              <tr><td colSpan={9}>
                <div className="empty"><p className="muted small">Cargando productos...</p></div>
              </td></tr>
            )}
            {!isLoading && filtered.length === 0 && (
              <tr><td colSpan={9}>
                <div className="empty">
                  <div className="empty-icon"><Search size={18} /></div>
                  <p className="empty-title">Sin resultados</p>
                  <p className="small muted">Probá con otros filtros.</p>
                </div>
              </td></tr>
            )}
            {filtered.map((p) => (
              <tr
                key={p.id}
                className={selected.has(p.id) ? 'selected' : ''}
                onClick={() => navigate(`/productos/${p.id}`)}
              >
                <td onClick={(e) => e.stopPropagation()}>
                  <input type="checkbox" className="checkbox" checked={selected.has(p.id)} onChange={() => toggleOne(p.id)} />
                </td>
                <td>
                  <div className="row gap-2">
                    <div className="img-ph" style={{ width: 28, height: 28, flexShrink: 0 }} />
                    <div>
                      <div style={{ fontWeight: 500, fontSize: 13, lineHeight: 1.3 }}>{p.nombre}</div>
                      {p.ubicacion && <div className="tiny t-4">{p.ubicacion}</div>}
                    </div>
                  </div>
                </td>
                <td className="sku">{p.sku}</td>
                <td><span className="tag">{p.categoria}</span></td>
                <td className="num t-3">{formatARS(p.costo)}</td>
                <td className="num fw-600">{formatARS(p.precio)}</td>
                <td className="num"><StockBadge p={p} /></td>
                <td><MLBadge p={p} /></td>
                <td onClick={(e) => e.stopPropagation()}>
                  <button
                    className="btn btn-icon btn-ghost btn-sm"
                    onClick={() => setDeleteTargets([p])}
                    title="Eliminar"
                  >
                    <MoreHorizontal size={14} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="table-footer">
          <span>{filtered.length} de {productos.length} productos{search && ` — "${search}"`}</span>
        </div>
      </div>

      {deleteTargets && (
        <DeleteModal
          productos={deleteTargets}
          onConfirm={confirmDelete}
          onClose={() => setDeleteTargets(null)}
          loading={deleteMutation.isPending}
        />
      )}
    </div>
  )
}
