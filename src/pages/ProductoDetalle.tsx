import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ArrowLeft, History, Link2, Unlink } from 'lucide-react'
import {
  useProducto, useMovimientosProducto,
  useCreateProducto, useUpdateProducto,
} from '../hooks/useProductos'
import { useVincularML, useDesvincularML } from '../hooks/useML'
import { formatDateTime, calcMargen, getErrorMessage } from '../lib/formatters'
import { useUI } from '../hooks/useUI'

type Tab = 'general' | 'stock' | 'ml' | 'movimientos'

const schema = z.object({
  nombre:      z.string().min(1, 'Requerido'),
  sku:         z.string().min(1, 'Requerido'),
  ean:         z.string().optional(),
  categoria:   z.string().min(1, 'Requerido'),
  proveedor:   z.string().optional(),
  descripcion: z.string().optional(),
  ubicacion:   z.string().optional(),
  stock_actual:  z.number().min(0, 'No puede ser negativo'),
  stock_minimo:  z.number().min(0, 'No puede ser negativo'),
  costo:  z.number().min(0, 'No puede ser negativo'),
  precio: z.number().min(0, 'No puede ser negativo'),
  activo: z.boolean(),
})

type FormData = z.infer<typeof schema>

const CATEGORIAS = ['Electrónica', 'Hogar', 'Ferretería', 'Textil', 'Alimentos', 'Deportes', 'Juguetes', 'Otros']

const TIPO_LABEL: Record<string, string> = {
  entrada:    'Entrada',
  salida:     'Salida',
  ajuste:     'Ajuste',
  venta:      'Venta',
  devolucion: 'Devolución',
}

const TIPO_COLOR: Record<string, string> = {
  entrada:    'success',
  salida:     'danger',
  ajuste:     'info',
  venta:      'warning',
  devolucion: 'info',
}

export default function ProductoDetallePage() {
  const { id } = useParams<{ id: string }>()
  const isNuevo = id === 'nuevo'
  const navigate = useNavigate()
  const { pushToast } = useUI()

  const [tab, setTab] = useState<Tab>('general')
  const [mlIdInput, setMlIdInput] = useState('')

  const { data: producto, isLoading } = useProducto(isNuevo ? undefined : id)
  const { data: movimientos = [] } = useMovimientosProducto(isNuevo ? undefined : id)
  const createMutation    = useCreateProducto()
  const updateMutation    = useUpdateProducto()
  const vincularMutation  = useVincularML()
  const desvincularMutation = useDesvincularML()

  const {
    register, handleSubmit, reset, control, getValues,
    formState: { errors, isDirty },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      nombre: '', sku: '', ean: '', categoria: '', proveedor: '',
      descripcion: '', ubicacion: '',
      stock_actual: 0, stock_minimo: 0,
      costo: 0, precio: 0,
      activo: true,
    },
  })

  useEffect(() => {
    if (producto) {
      reset({
        nombre:      producto.nombre,
        sku:         producto.sku,
        ean:         producto.ean ?? '',
        categoria:   producto.categoria,
        proveedor:   producto.proveedor ?? '',
        descripcion: producto.descripcion ?? '',
        ubicacion:   producto.ubicacion ?? '',
        stock_actual:  producto.stock_actual,
        stock_minimo:  producto.stock_minimo,
        costo:  producto.costo,
        precio: producto.precio,
        activo: producto.activo,
      })
    }
  }, [producto, reset])

  const costo  = useWatch({ control, name: 'costo' })
  const precio = useWatch({ control, name: 'precio' })
  const activo = useWatch({ control, name: 'activo' })
  const margen = calcMargen(Number(costo), Number(precio))

  async function onSubmit(data: FormData) {
    try {
      if (isNuevo) {
        const created = await createMutation.mutateAsync(data)
        pushToast({ type: 'success', title: 'Producto creado', body: data.nombre })
        navigate(`/productos/${created.id}`, { replace: true })
      } else {
        await updateMutation.mutateAsync({ id: id!, input: data })
        pushToast({ type: 'success', title: 'Cambios guardados' })
      }
    } catch (e) {
      pushToast({ type: 'error', title: 'Error al guardar', body: getErrorMessage(e) })
    }
  }

  const isSaving = createMutation.isPending || updateMutation.isPending

  if (!isNuevo && isLoading) {
    return (
      <div className="page">
        <div className="empty"><p className="muted small">Cargando producto...</p></div>
      </div>
    )
  }

  const TABS: { key: Tab; label: string }[] = [
    { key: 'general',     label: 'General' },
    { key: 'stock',       label: 'Stock y precios' },
    { key: 'ml',          label: 'MercadoLibre' },
    { key: 'movimientos', label: 'Movimientos' },
  ]

  return (
    <div className="page">
      {/* Header */}
      <div className="page-header">
        <div>
          <button className="btn btn-ghost btn-sm" onClick={() => navigate('/productos')} style={{ marginBottom: 6 }}>
            <ArrowLeft size={13} />Productos
          </button>
          <h1 className="page-title">
            {isNuevo ? 'Nuevo producto' : (producto?.nombre ?? '—')}
          </h1>
          {!isNuevo && producto && (
            <p className="page-subtitle">
              <span className="mono">{producto.sku}</span>
              {' · '}creado el {formatDateTime(producto.creado_en)}
            </p>
          )}
        </div>
        <div className="row gap-2">
          {!isNuevo && (
            <button className="btn btn-default">
              <History size={13} />Historial
            </button>
          )}
          <button className="btn btn-default" onClick={() => navigate('/productos')}>
            Cancelar
          </button>
          <button
            className="btn btn-accent"
            onClick={handleSubmit(onSubmit)}
            disabled={isSaving || (!isNuevo && !isDirty)}
          >
            {isSaving ? 'Guardando...' : isNuevo ? 'Crear producto' : 'Guardar cambios'}
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs">
        {TABS.map(({ key, label }) => (
          <button
            key={key}
            className={`tab${tab === key ? ' active' : ''}`}
            onClick={() => setTab(key)}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Layout 2/3 + 1/3 */}
      <div className="grid" style={{ gridTemplateColumns: '1fr 300px', gap: 20, alignItems: 'start' }}>

        {/* Columna izquierda — formulario */}
        <form onSubmit={handleSubmit(onSubmit)}>

          {/* TAB: General */}
          {tab === 'general' && (
            <div className="card">
              <div className="card-header"><p className="card-title">Información general</p></div>
              <div className="card-body col gap-4">

                <div className="field">
                  <label className="field-label">Nombre del producto</label>
                  <input className={`input${errors.nombre ? ' input-error' : ''}`} {...register('nombre')} placeholder="Ej: Auriculares Bluetooth JBL" />
                  {errors.nombre && <span className="field-error">{errors.nombre.message}</span>}
                </div>

                <div className="grid grid-2" style={{ gap: 12 }}>
                  <div className="field">
                    <label className="field-label">SKU</label>
                    <input className={`input${errors.sku ? ' input-error' : ''}`} {...register('sku')} placeholder="Ej: EL-AUR-001" style={{ fontFamily: 'var(--font-mono)' }} />
                    {errors.sku && <span className="field-error">{errors.sku.message}</span>}
                  </div>
                  <div className="field">
                    <label className="field-label">EAN / Código de barras</label>
                    <input className="input" {...register('ean')} placeholder="Ej: 4010158212908" style={{ fontFamily: 'var(--font-mono)' }} />
                  </div>
                </div>

                <div className="grid grid-2" style={{ gap: 12 }}>
                  <div className="field">
                    <label className="field-label">Categoría</label>
                    <select className={`select${errors.categoria ? ' input-error' : ''}`} {...register('categoria')}>
                      <option value="">Seleccioná una categoría</option>
                      {CATEGORIAS.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                    {errors.categoria && <span className="field-error">{errors.categoria.message}</span>}
                  </div>
                  <div className="field">
                    <label className="field-label">Proveedor</label>
                    <input className="input" {...register('proveedor')} placeholder="Ej: Sound Import S.A." />
                  </div>
                </div>

                <div className="field">
                  <label className="field-label">Descripción</label>
                  <textarea className="textarea" {...register('descripcion')} placeholder="Descripción del producto para uso interno y MercadoLibre..." rows={3} />
                </div>

              </div>
            </div>
          )}

          {/* TAB: Stock y precios */}
          {tab === 'stock' && (
            <div className="col gap-4">
              <div className="card">
                <div className="card-header"><p className="card-title">Stock e inventario</p></div>
                <div className="card-body">
                  <div className="grid grid-3" style={{ gap: 12 }}>
                    <div className="field">
                      <label className="field-label">Stock actual</label>
                      <input
                        type="number" min={0} className={`input${errors.stock_actual ? ' input-error' : ''}`}
                        {...register('stock_actual', { valueAsNumber: true })}
                        style={{ fontFamily: 'var(--font-mono)' }}
                        readOnly={!isNuevo}
                        title={!isNuevo ? 'Usá un ajuste de stock para modificar' : undefined}
                      />
                      {!isNuevo && <span className="field-hint">Modificar desde Stock → Nuevo ajuste</span>}
                      {errors.stock_actual && <span className="field-error">{errors.stock_actual.message}</span>}
                    </div>
                    <div className="field">
                      <label className="field-label">Stock mínimo</label>
                      <input type="number" min={0} className="input" {...register('stock_minimo', { valueAsNumber: true })} style={{ fontFamily: 'var(--font-mono)' }} />
                    </div>
                    <div className="field">
                      <label className="field-label">Ubicación</label>
                      <input className="input" {...register('ubicacion')} placeholder="Ej: A-12-03" style={{ fontFamily: 'var(--font-mono)' }} />
                    </div>
                  </div>
                </div>
              </div>

              <div className="card">
                <div className="card-header"><p className="card-title">Precios</p></div>
                <div className="card-body col gap-4">
                  <div className="grid grid-2" style={{ gap: 12 }}>
                    <div className="field">
                      <label className="field-label">Costo</label>
                      <div className="input-group">
                        <span className="prefix">$</span>
                        <input type="number" min={0} className="input" {...register('costo', { valueAsNumber: true })} style={{ fontFamily: 'var(--font-mono)' }} />
                      </div>
                    </div>
                    <div className="field">
                      <label className="field-label">Precio de venta</label>
                      <div className="input-group">
                        <span className="prefix">$</span>
                        <input type="number" min={0} className="input" {...register('precio', { valueAsNumber: true })} style={{ fontFamily: 'var(--font-mono)' }} />
                      </div>
                    </div>
                  </div>

                  {/* Margen calculado */}
                  <div style={{
                    background: 'var(--bg-subtle)',
                    borderRadius: 'var(--r-md)',
                    padding: '10px 14px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}>
                    <span className="small t-3">Margen bruto</span>
                    <span
                      className="mono fw-600"
                      style={{ color: margen > 0 ? 'var(--success)' : 'var(--danger)', fontSize: 15 }}
                    >
                      {margen}%
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB: MercadoLibre */}
          {tab === 'ml' && (
            <div className="card">
              <div className="card-header"><p className="card-title">MercadoLibre</p></div>
              <div className="card-body">
                {producto?.ml_item_id ? (
                  <div className="col gap-4">
                    <div style={{
                      background: 'var(--success-soft)',
                      border: '1px solid color-mix(in oklab, var(--success) 30%, transparent)',
                      borderRadius: 'var(--r-md)',
                      padding: '12px 14px',
                    }}>
                      <div className="row gap-2 mb-1">
                        <Link2 size={14} style={{ color: 'var(--success)' }} />
                        <span className="fw-600 small" style={{ color: 'var(--accent-text)' }}>Vinculado a MercadoLibre</span>
                      </div>
                      <span className="mono small t-3">{producto.ml_item_id}</span>
                    </div>
                    <div className="grid grid-2" style={{ gap: 12 }}>
                      <div className="field">
                        <label className="field-label">Precio en ML</label>
                        <div className="input-group">
                          <span className="prefix">$</span>
                          <input type="number" className="input" defaultValue={producto.ml_precio ?? ''} style={{ fontFamily: 'var(--font-mono)' }} readOnly />
                        </div>
                      </div>
                      <div className="field">
                        <label className="field-label">Estado</label>
                        <div style={{ paddingTop: 6 }}>
                          {producto.ml_estado === 'active' && <span className="badge success"><span className="dot" />Activo</span>}
                          {producto.ml_estado === 'paused' && <span className="badge warning"><span className="dot" />Pausado</span>}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-default btn-sm"
                      style={{ width: 'fit-content', color: 'var(--danger-text)' }}
                      disabled={desvincularMutation.isPending}
                      onClick={() => desvincularMutation.mutate(id!, {
                        onSuccess: () => pushToast({ type: 'success', title: 'Producto desvinculado de MercadoLibre' }),
                        onError:   (e) => pushToast({ type: 'error', title: 'Error al desvincular', body: getErrorMessage(e) }),
                      })}
                    >
                      <Unlink size={12} />
                      {desvincularMutation.isPending ? 'Desvinculando...' : 'Desvincular de ML'}
                    </button>
                  </div>
                ) : (
                  <div className="col gap-4">
                    <div className="field">
                      <label className="field-label">ID de publicación en MercadoLibre</label>
                      <div className="row gap-2">
                        <input
                          className="input"
                          placeholder="ej: MLA123456789"
                          value={mlIdInput}
                          onChange={(e) => setMlIdInput(e.target.value.trim())}
                          style={{ fontFamily: 'var(--font-mono)' }}
                          disabled={isNuevo}
                        />
                        <button
                          type="button"
                          className="btn btn-accent"
                          style={{ flexShrink: 0 }}
                          disabled={!mlIdInput || vincularMutation.isPending || isNuevo}
                          onClick={() => vincularMutation.mutate(
                            { productoId: id!, mlItemId: mlIdInput },
                            {
                              onSuccess: () => {
                                pushToast({ type: 'success', title: 'Producto vinculado a MercadoLibre' })
                                setMlIdInput('')
                              },
                              onError: (e) => pushToast({ type: 'error', title: 'Error al vincular', body: getErrorMessage(e) }),
                            }
                          )}
                        >
                          {vincularMutation.isPending ? 'Vinculando...' : 'Vincular'}
                        </button>
                      </div>
                      {vincularMutation.isError && (
                        <span className="field-error">{getErrorMessage(vincularMutation.error)}</span>
                      )}
                    </div>
                    <p className="small muted">
                      Pegá el ID de una publicación existente de tu cuenta de MercadoLibre.
                      {isNuevo && <><br />Guardá el producto primero para poder vincularlo.</>}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB: Movimientos */}
          {tab === 'movimientos' && (
            <div className="table-wrap">
              {movimientos.length === 0 ? (
                <div className="empty">
                  <p className="empty-title">Sin movimientos</p>
                  <p className="small muted">Los movimientos de stock aparecerán aquí.</p>
                </div>
              ) : (
                <table className="tbl">
                  <thead>
                    <tr>
                      <th>Fecha</th>
                      <th>Tipo</th>
                      <th>Motivo</th>
                      <th>Usuario</th>
                      <th className="num">Cantidad</th>
                      <th className="num">Stock final</th>
                    </tr>
                  </thead>
                  <tbody>
                    {movimientos.map((m) => (
                      <tr key={m.id}>
                        <td className="mono" style={{ fontSize: 12, color: 'var(--text-3)' }}>{formatDateTime(m.creado_en)}</td>
                        <td><span className={`badge ${TIPO_COLOR[m.tipo] ?? ''}`}>{TIPO_LABEL[m.tipo] ?? m.tipo}</span></td>
                        <td className="small t-3">{m.motivo ?? '—'}</td>
                        <td className="small">{m.usuario_nombre ?? '—'}</td>
                        <td className="num mono fw-600" style={{ color: m.cantidad >= 0 ? 'var(--success)' : 'var(--danger)' }}>
                          {m.cantidad > 0 ? `+${m.cantidad}` : m.cantidad}
                        </td>
                        <td className="num mono">{m.stock_final}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </form>

        {/* Columna derecha — sidebar */}
        <div className="col gap-4">
          {/* Foto */}
          <div className="card">
            <div className="card-header"><p className="card-title">Foto principal</p></div>
            <div className="card-body col gap-3">
              <div className="img-ph" style={{ width: '100%', aspectRatio: '1/1', borderRadius: 'var(--r-md)' }}>
                <span>Sin foto</span>
              </div>
              <div className="grid grid-3" style={{ gap: 6 }}>
                {[0, 1, 2].map((i) => (
                  <div key={i} className="img-ph" style={{ aspectRatio: '1/1', borderRadius: 'var(--r-sm)' }} />
                ))}
              </div>
              <button type="button" className="btn btn-default btn-sm w-full">Subir foto</button>
            </div>
          </div>

          {/* Estado */}
          <div className="card">
            <div className="card-header"><p className="card-title">Estado</p></div>
            <div className="card-body">
              <label className="row justify-between" style={{ cursor: 'pointer' }}>
                <span className="small">Producto activo</span>
                <input type="checkbox" style={{ display: 'none' }} {...register('activo')} />
                <div
                  className={`switch${activo ? ' on' : ''}`}
                  onClick={() => reset({ ...getValues(), activo: !activo })}
                />
              </label>
              <p className="tiny t-4 mt-2">
                {activo
                  ? 'El producto aparece en el catálogo y puede venderse.'
                  : 'El producto está inactivo y no puede venderse.'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
