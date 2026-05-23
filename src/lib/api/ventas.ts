import { supabase } from '../supabase'
import type { Venta, MetodoPago } from '../../types'

export type VentaItemInput = {
  producto_id: string
  cantidad: number
  precio_unitario: number
}

export type VentaInput = {
  cliente: string
  metodo_pago: MetodoPago
  descuento: number
  items: VentaItemInput[]
}

export async function fetchVentas(): Promise<Venta[]> {
  const { data, error } = await supabase
    .from('ventas')
    .select(`*, venta_items(*, productos(sku, nombre))`)
    .order('creado_en', { ascending: false })
    .limit(300)
  if (error) throw error
  return (data ?? []).map(mapVenta)
}

export async function createVenta(input: VentaInput): Promise<Venta> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Sin sesión activa')

  const subtotal = input.items.reduce((s, it) => s + it.precio_unitario * it.cantidad, 0)
  const total = subtotal * (1 - input.descuento / 100)

  // 1. Insert venta (numero auto-generado por trigger)
  const { data: venta, error: ve } = await supabase
    .from('ventas')
    .insert({
      canal: 'deposito',
      cliente: input.cliente || null,
      vendedor_id: user.id,
      metodo_pago: input.metodo_pago,
      subtotal,
      descuento: input.descuento,
      total,
      estado: 'completada',
    })
    .select()
    .single()
  if (ve) throw ve

  // 2. Insert items
  const { error: ie } = await supabase.from('venta_items').insert(
    input.items.map((it) => ({
      venta_id: venta.id,
      producto_id: it.producto_id,
      cantidad: it.cantidad,
      precio_unitario: it.precio_unitario,
      subtotal: it.precio_unitario * it.cantidad,
    }))
  )
  if (ie) throw ie

  // 3. Por cada item: movimiento + descontar stock
  for (const it of input.items) {
    const { data: prod, error: pe } = await supabase
      .from('productos')
      .select('stock_actual')
      .eq('id', it.producto_id)
      .single()
    if (pe) throw pe

    const stock_anterior = prod.stock_actual
    const stock_final = stock_anterior - it.cantidad

    const { error: me } = await supabase.from('movimientos').insert({
      producto_id: it.producto_id,
      tipo: 'venta',
      cantidad: -it.cantidad,
      stock_anterior,
      stock_final,
      motivo: `Venta ${venta.numero}`,
      usuario_id: user.id,
    })
    if (me) throw me

    const { error: se } = await supabase
      .from('productos')
      .update({ stock_actual: stock_final })
      .eq('id', it.producto_id)
    if (se) throw se
  }

  return { ...venta, items: [] }
}

export async function anularVenta(id: string, motivo: string): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Sin sesión activa')

  // 1. Obtener items
  const { data: items, error: ie } = await supabase
    .from('venta_items')
    .select(`*, productos(stock_actual)`)
    .eq('venta_id', id)
  if (ie) throw ie

  // 2. Reponer stock con movimiento de devolución
  for (const item of items ?? []) {
    const stock_anterior = (item.productos as any)?.stock_actual ?? 0
    const stock_final = stock_anterior + item.cantidad

    const { error: me } = await supabase.from('movimientos').insert({
      producto_id: item.producto_id,
      tipo: 'devolucion',
      cantidad: item.cantidad,
      stock_anterior,
      stock_final,
      motivo: `Anulación venta`,
      usuario_id: user.id,
    })
    if (me) throw me

    const { error: se } = await supabase
      .from('productos')
      .update({ stock_actual: stock_final })
      .eq('id', item.producto_id)
    if (se) throw se
  }

  // 3. Marcar venta como anulada
  const { error: ve } = await supabase
    .from('ventas')
    .update({ estado: 'anulada', motivo_anulacion: motivo })
    .eq('id', id)
  if (ve) throw ve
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
