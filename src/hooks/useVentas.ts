import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  fetchVentas, createVenta, anularVenta,
  type VentaInput,
} from '../lib/api/ventas'
import { PRODUCTOS_KEY } from './useProductos'
import { MOVIMIENTOS_KEY } from './useMovimientos'

export const VENTAS_KEY = ['ventas'] as const

export function useVentas() {
  return useQuery({
    queryKey: VENTAS_KEY,
    queryFn: fetchVentas,
  })
}

export function useCreateVenta() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: VentaInput) => createVenta(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: VENTAS_KEY })
      qc.invalidateQueries({ queryKey: PRODUCTOS_KEY })
      qc.invalidateQueries({ queryKey: MOVIMIENTOS_KEY })
      qc.invalidateQueries({ queryKey: ['movimientos-recientes'] })
    },
  })
}

export function useAnularVenta() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, motivo }: { id: string; motivo: string }) => anularVenta(id, motivo),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: VENTAS_KEY })
      qc.invalidateQueries({ queryKey: PRODUCTOS_KEY })
      qc.invalidateQueries({ queryKey: MOVIMIENTOS_KEY })
      qc.invalidateQueries({ queryKey: ['movimientos-recientes'] })
    },
  })
}
