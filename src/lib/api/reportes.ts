import { supabase } from '../supabase'
import { fetchMLPublicaciones, fetchMLOrdenes, fetchMLPreguntas } from './ml'
import type { Venta, Producto, Movimiento, TipoMovimiento } from '../../types'
import type { MLItem, MLOrder } from './ml'

export type { MLItem, MLOrder }

export type FiltrosMovimientos = {
  productoId?: string
  tipos?: TipoMovimiento[]
  desde?: Date
  hasta?: Date
}

function endOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999)
}

export async function fetchVentasPorPeriodo(desde: Date, hasta: Date): Promise<Venta[]> {
  const { data, error } = await supabase
    .from('ventas')
    .select(`*, venta_items(*, productos(sku, nombre))`)
    .gte('creado_en', desde.toISOString())
    .lte('creado_en', endOfDay(hasta).toISOString())
    .order('creado_en', { ascending: false })
  if (error) throw error
  return (data ?? []).map(mapVenta)
}

export async function fetchStockCritico(): Promise<Producto[]> {
  const { data, error } = await supabase
    .from('productos')
    .select('*')
    .eq('activo', true)
    .order('nombre')
  if (error) throw error
  // PostgREST no soporta comparación entre columnas; filtramos client-side
  return (data ?? []).filter((p) => p.stock_actual <= p.stock_minimo)
}

export async function fetchMovimientosFiltrados(filtros: FiltrosMovimientos = {}): Promise<Movimiento[]> {
  let q = supabase
    .from('movimientos')
    .select(`*, user_profiles(nombre), productos(sku, nombre)`)
    .order('creado_en', { ascending: false })
    .limit(1000)

  if (filtros.desde) q = q.gte('creado_en', filtros.desde.toISOString())
  if (filtros.hasta) q = q.lte('creado_en', endOfDay(filtros.hasta).toISOString())
  if (filtros.productoId) q = q.eq('producto_id', filtros.productoId)
  if (filtros.tipos?.length) q = q.in('tipo', filtros.tipos)

  const { data, error } = await q
  if (error) throw error
  return mapMovimientos(data ?? [])
}

export async function fetchOrdenesMLPeriodo(desde: Date, hasta: Date): Promise<MLOrder[]> {
  const todas = await fetchMLOrdenes(200)
  const desdeMs = desde.getTime()
  const hastaMs = endOfDay(hasta).getTime()
  return todas.filter((o) => {
    const t = new Date(o.date_created).getTime()
    return t >= desdeMs && t <= hastaMs
  })
}

export async function fetchPublicacionesMLReporte(): Promise<MLItem[]> {
  return fetchMLPublicaciones()
}

export async function fetchPreguntasPendientes(): Promise<number> {
  const preguntas = await fetchMLPreguntas()
  return preguntas.filter((p) => p.status === 'UNANSWERED').length
}

function mapVenta(v: any): Venta {
  return {
    ...v,
    vendedor_nombre: v.vendedor_nombre ?? v.user_profiles?.nombre ?? '—',
    items: (v.venta_items ?? []).map((i: any) => ({
      producto_id:     i.producto_id,
      producto_nombre: i.productos?.nombre ?? '',
      producto_sku:    i.productos?.sku ?? '',
      cantidad:        i.cantidad,
      precio_unitario: i.precio_unitario,
      subtotal:        i.subtotal,
    })),
  }
}

function mapMovimientos(data: any[]): Movimiento[] {
  return data.map((m) => ({
    ...m,
    usuario_nombre:  m.user_profiles?.nombre ?? 'Sistema',
    producto_nombre: m.productos?.nombre ?? '',
    producto_sku:    m.productos?.sku ?? '',
  }))
}
