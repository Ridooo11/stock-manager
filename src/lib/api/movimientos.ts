import { supabase } from '../supabase'
import type { Movimiento, TipoMovimiento } from '../../types'

export async function fetchMovimientosRecientes(limit = 10): Promise<Movimiento[]> {
  const { data, error } = await supabase
    .from('movimientos')
    .select(`*, user_profiles(nombre), productos(sku, nombre)`)
    .order('creado_en', { ascending: false })
    .limit(limit)
  if (error) throw error
  return mapMovimientos(data ?? [])
}

export async function fetchMovimientos(): Promise<Movimiento[]> {
  const { data, error } = await supabase
    .from('movimientos')
    .select(`*, user_profiles(nombre), productos(sku, nombre)`)
    .order('creado_en', { ascending: false })
    .limit(500)
  if (error) throw error
  return mapMovimientos(data ?? [])
}

export type AjusteInput = {
  producto_id: string
  tipo: TipoMovimiento
  cantidad: number
  motivo: string
}

export async function createAjuste(input: AjusteInput): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Sin sesión activa')

  const { data: prod, error: pe } = await supabase
    .from('productos')
    .select('stock_actual')
    .eq('id', input.producto_id)
    .single()
  if (pe) throw pe

  const stock_anterior = prod.stock_actual
  const stock_final = stock_anterior + input.cantidad

  const { error: me } = await supabase.from('movimientos').insert({
    producto_id: input.producto_id,
    tipo: input.tipo,
    cantidad: input.cantidad,
    stock_anterior,
    stock_final,
    motivo: input.motivo || null,
    usuario_id: user?.id ?? null,
  })
  if (me) throw me

  const { error: se } = await supabase
    .from('productos')
    .update({ stock_actual: stock_final })
    .eq('id', input.producto_id)
  if (se) throw se
}

function mapMovimientos(data: any[]): Movimiento[] {
  return data.map((m) => ({
    ...m,
    usuario_nombre: m.user_profiles?.nombre ?? 'Sistema',
    producto_nombre: m.productos?.nombre ?? '',
    producto_sku: m.productos?.sku ?? '',
  }))
}
