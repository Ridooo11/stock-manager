import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  fetchMovimientos, fetchMovimientosRecientes,
  createAjuste, type AjusteInput,
} from '../lib/api/movimientos'
import { PRODUCTOS_KEY } from './useProductos'

export const MOVIMIENTOS_KEY = ['movimientos'] as const

export function useMovimientos() {
  return useQuery({
    queryKey: MOVIMIENTOS_KEY,
    queryFn: fetchMovimientos,
  })
}

export function useMovimientosRecientes(limit = 10) {
  return useQuery({
    queryKey: ['movimientos-recientes', limit],
    queryFn: () => fetchMovimientosRecientes(limit),
  })
}

export function useCreateAjuste() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: AjusteInput) => createAjuste(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: MOVIMIENTOS_KEY })
      qc.invalidateQueries({ queryKey: ['movimientos-recientes'] })
      qc.invalidateQueries({ queryKey: PRODUCTOS_KEY })
    },
  })
}
