import { supabase } from '../supabase'
import type { Producto, Movimiento } from '../../types'

export async function fetchProductos(): Promise<Producto[]> {
  const { data, error } = await supabase
    .from('productos')
    .select('*')
    .is('deleted_at', null)
    .order('nombre')
  if (error) throw error
  return data as Producto[]
}

export async function fetchProducto(id: string): Promise<Producto> {
  const { data, error } = await supabase
    .from('productos')
    .select('*')
    .eq('id', id)
    .is('deleted_at', null)
    .single()
  if (error) throw error
  return data as Producto
}

export async function fetchMovimientosProducto(productoId: string): Promise<Movimiento[]> {
  const { data, error } = await supabase
    .from('movimientos')
    .select(`*, user_profiles(nombre)`)
    .eq('producto_id', productoId)
    .order('creado_en', { ascending: false })
    .limit(50)
  if (error) throw error
  return (data ?? []).map((m: any) => ({
    ...m,
    usuario_nombre: m.user_profiles?.nombre ?? 'Sistema',
  })) as Movimiento[]
}

export type ProductoInput = Omit<Producto, 'id' | 'creado_en' | 'actualizado_en'>

export async function createProducto(input: Partial<ProductoInput>): Promise<Producto> {
  const { data, error } = await supabase
    .from('productos')
    .insert(input)
    .select()
    .single()
  if (error) throw error
  return data as Producto
}

export async function updateProducto(id: string, input: Partial<ProductoInput>): Promise<Producto> {
  const { data, error } = await supabase
    .from('productos')
    .update(input)
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data as Producto
}

export async function deleteProducto(id: string): Promise<void> {
  const { error } = await supabase
    .from('productos')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', id)
  if (error) throw error
}
