import { useState, useRef, useEffect } from 'react'
import { ExternalLink, Pause, Play, Search, RefreshCw, AlertTriangle } from 'lucide-react'
import {
  useMLPublicaciones,
  usePauseMLItem,
  useActivateMLItem,
  useUpdateMLStock,
  useUpdateMLPrice,
} from '../../hooks/useML'
import { useUI } from '../../hooks/useUI'
import { formatARS, getErrorMessage } from '../../lib/formatters'

const ESTADO_LABEL: Record<string, string> = {
  active: 'Activa',
  paused: 'Pausada',
  closed: 'Finalizada',
}

function EditableNumber({
  value,
  onSave,
  format,
  min = 0,
}: {
  value: number
  onSave: (v: number) => Promise<void>
  format: (v: number) => string
  min?: number
}) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft]     = useState('')
  const [saving, setSaving]   = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (editing) inputRef.current?.select()
  }, [editing])

  function start() {
    setDraft(String(value))
    setEditing(true)
  }

  function cancel() {
    setEditing(false)
  }

  async function commit() {
    const parsed = parseFloat(draft)
    if (isNaN(parsed) || parsed < min || parsed === value) {
      cancel()
      return
    }
    setSaving(true)
    try {
      await onSave(parsed)
    } finally {
      setSaving(false)
      setEditing(false)
    }
  }

  if (editing) {
    return (
      <input
        ref={inputRef}
        type="number"
        min={min}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') commit()
          if (e.key === 'Escape') cancel()
        }}
        disabled={saving}
        style={{
          width: 90,
          padding: '2px 6px',
          fontSize: 13,
          fontFamily: 'inherit',
          border: '1px solid var(--accent)',
          borderRadius: 4,
          background: 'var(--bg)',
          color: 'var(--text)',
          textAlign: 'right',
        }}
      />
    )
  }

  return (
    <span
      onClick={start}
      title="Hacer click para editar"
      style={{
        cursor: 'text',
        padding: '2px 4px',
        borderRadius: 4,
        display: 'inline-block',
        opacity: saving ? 0.5 : 1,
      }}
      className="editable-cell"
    >
      {format(value)}
    </span>
  )
}

export default function MLPublicacionesPage() {
  const { pushToast } = useUI()
  const { data: items = [], isLoading, isError, error, refetch } = useMLPublicaciones()
  const pauseMut    = usePauseMLItem()
  const activateMut = useActivateMLItem()
  const stockMut    = useUpdateMLStock()
  const priceMut    = useUpdateMLPrice()
  const [search, setSearch] = useState('')

  const filtered = search
    ? items.filter((i) =>
        i.title.toLowerCase().includes(search.toLowerCase()) ||
        i.id.toLowerCase().includes(search.toLowerCase())
      )
    : items

  async function toggleEstado(itemId: string, current: string) {
    try {
      if (current === 'active') {
        await pauseMut.mutateAsync(itemId)
        pushToast({ type: 'success', title: 'Publicación pausada' })
      } else {
        await activateMut.mutateAsync(itemId)
        pushToast({ type: 'success', title: 'Publicación activada' })
      }
    } catch (e) {
      pushToast({ type: 'error', title: 'Error', body: getErrorMessage(e) })
    }
  }

  async function saveStock(itemId: string, quantity: number) {
    try {
      await stockMut.mutateAsync({ itemId, quantity })
      pushToast({ type: 'success', title: 'Stock actualizado' })
    } catch (e) {
      pushToast({ type: 'error', title: 'Error al actualizar stock', body: getErrorMessage(e) })
      throw e
    }
  }

  async function savePrice(itemId: string, price: number) {
    try {
      await priceMut.mutateAsync({ itemId, price })
      pushToast({ type: 'success', title: 'Precio actualizado' })
    } catch (e) {
      pushToast({ type: 'error', title: 'Error al actualizar precio', body: getErrorMessage(e) })
      throw e
    }
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Publicaciones</h1>
          <p className="page-subtitle">Tus publicaciones activas en MercadoLibre</p>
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

      <div className="table-wrap">
        <div className="table-toolbar">
          <div className="input-group" style={{ width: 300 }}>
            <span className="prefix"><Search size={13} /></span>
            <input
              placeholder="Buscar por título o ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <span className="muted small" style={{ marginLeft: 'auto' }}>
            {filtered.length} publicaciones · click en precio o stock para editar
          </span>
        </div>

        {isLoading ? (
          <div className="empty"><p className="muted small">Cargando publicaciones...</p></div>
        ) : filtered.length === 0 ? (
          <div className="empty">
            <p className="empty-title">Sin publicaciones</p>
            <p className="small muted">
              {items.length === 0 ? 'No se encontraron publicaciones en tu cuenta ML.' : 'Sin resultados para la búsqueda.'}
            </p>
          </div>
        ) : (
          <table className="tbl">
            <thead>
              <tr>
                <th>Publicación</th>
                <th className="num">Precio</th>
                <th className="num">Stock ML</th>
                <th className="num">Vendidos</th>
                <th>Estado</th>
                <th style={{ width: 80 }} />
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => (
                <tr key={item.id}>
                  <td>
                    <div className="row gap-2">
                      {item.thumbnail && (
                        <img
                          src={item.thumbnail}
                          alt=""
                          style={{ width: 32, height: 32, borderRadius: 4, objectFit: 'cover', flexShrink: 0 }}
                        />
                      )}
                      <div style={{ minWidth: 0 }}>
                        <div className="fw-500 small" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 380 }}>
                          {item.title}
                        </div>
                        <div className="tiny mono muted">{item.id}</div>
                      </div>
                    </div>
                  </td>
                  <td className="num fw-500">
                    {item.status !== 'closed' ? (
                      <EditableNumber
                        value={item.price}
                        onSave={(v) => savePrice(item.id, v)}
                        format={formatARS}
                        min={1}
                      />
                    ) : (
                      formatARS(item.price)
                    )}
                  </td>
                  <td className="num">
                    {item.status !== 'closed' ? (
                      <EditableNumber
                        value={item.available_quantity}
                        onSave={(v) => saveStock(item.id, Math.round(v))}
                        format={(v) => String(v)}
                        min={0}
                      />
                    ) : (
                      <span style={{ color: 'var(--danger-text)' }}>{item.available_quantity}</span>
                    )}
                  </td>
                  <td className="num">{item.sold_quantity}</td>
                  <td>
                    <span className={`badge ${item.status === 'active' ? 'success' : item.status === 'paused' ? 'warning' : 'danger'}`}>
                      <span className="dot" />{ESTADO_LABEL[item.status] ?? item.status}
                    </span>
                  </td>
                  <td>
                    <div className="row gap-1" style={{ justifyContent: 'flex-end' }}>
                      {item.status !== 'closed' && (
                        <button
                          className="btn btn-ghost btn-sm btn-icon"
                          title={item.status === 'active' ? 'Pausar' : 'Activar'}
                          onClick={() => toggleEstado(item.id, item.status)}
                          disabled={pauseMut.isPending || activateMut.isPending}
                        >
                          {item.status === 'active' ? <Pause size={13} /> : <Play size={13} />}
                        </button>
                      )}
                      <a
                        href={item.permalink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-ghost btn-sm btn-icon"
                        title="Ver en MercadoLibre"
                      >
                        <ExternalLink size={13} />
                      </a>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
