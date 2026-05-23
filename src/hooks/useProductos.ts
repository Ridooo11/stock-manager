import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  fetchProductos, fetchProducto, fetchMovimientosProducto,
  createProducto, updateProducto, deleteProducto,
  type ProductoInput,
} from '../lib/api/productos'

export const PRODUCTOS_KEY = ['productos'] as const

export function useProductos() {
  return useQuery({
    queryKey: PRODUCTOS_KEY,
    queryFn: fetchProductos,
  })
}

export function useProducto(id: string | undefined) {
  return useQuery({
    queryKey: ['producto', id],
    queryFn: () => fetchProducto(id!),
    enabled: !!id && id !== 'nuevo',
  })
}

export function useMovimientosProducto(productoId: string | undefined) {
  return useQuery({
    queryKey: ['movimientos', productoId],
    queryFn: () => fetchMovimientosProducto(productoId!),
    enabled: !!productoId,
  })
}

export function useCreateProducto() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: Partial<ProductoInput>) => createProducto(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: PRODUCTOS_KEY }),
  })
}

export function useUpdateProducto() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<ProductoInput> }) =>
      updateProducto(id, input),
    onSuccess: (_data, { id }) => {
      qc.invalidateQueries({ queryKey: PRODUCTOS_KEY })
      qc.invalidateQueries({ queryKey: ['producto', id] })
    },
  })
}

export function useDeleteProducto() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteProducto(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: PRODUCTOS_KEY }),
  })
}
