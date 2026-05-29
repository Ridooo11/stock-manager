import { useQuery, keepPreviousData } from '@tanstack/react-query'
import {
  fetchVentasPorPeriodo,
  fetchStockCritico,
  fetchMovimientosFiltrados,
  fetchOrdenesMLPeriodo,
  fetchPublicacionesMLReporte,
  fetchPreguntasPendientes,
  type FiltrosMovimientos,
  type MLItem,
  type MLOrder,
} from '../lib/api/reportes'
import type { Venta, Producto, Movimiento } from '../types'

export type Periodo = { desde: Date; hasta: Date }

const STALE_5M = 5 * 60 * 1000
const STALE_1M = 60 * 1000

export function useVentasPeriodo(periodo: Periodo) {
  return useQuery<Venta[]>({
    queryKey: ['reportes', 'ventas', periodo.desde.toISOString(), periodo.hasta.toISOString()],
    queryFn: () => fetchVentasPorPeriodo(periodo.desde, periodo.hasta),
    staleTime: STALE_5M,
    placeholderData: keepPreviousData,
  })
}

export function useStockCritico() {
  return useQuery<Producto[]>({
    queryKey: ['reportes', 'stock-critico'],
    queryFn: fetchStockCritico,
    staleTime: STALE_1M,
  })
}

export function useMovimientosFiltrados(filtros: FiltrosMovimientos) {
  return useQuery<Movimiento[]>({
    queryKey: ['reportes', 'movimientos', filtros],
    queryFn: () => fetchMovimientosFiltrados(filtros),
    staleTime: STALE_5M,
    placeholderData: keepPreviousData,
  })
}

export function useOrdenesMLPeriodo(periodo: Periodo) {
  return useQuery<MLOrder[]>({
    queryKey: ['reportes', 'ordenes-ml', periodo.desde.toISOString(), periodo.hasta.toISOString()],
    queryFn: () => fetchOrdenesMLPeriodo(periodo.desde, periodo.hasta),
    staleTime: STALE_5M,
    placeholderData: keepPreviousData,
  })
}

export function usePublicacionesMLReporte() {
  return useQuery<MLItem[]>({
    queryKey: ['reportes', 'publicaciones-ml'],
    queryFn: fetchPublicacionesMLReporte,
    staleTime: STALE_5M,
  })
}

export function usePreguntasPendientes() {
  return useQuery<number>({
    queryKey: ['reportes', 'preguntas-pendientes'],
    queryFn: fetchPreguntasPendientes,
    staleTime: STALE_1M,
  })
}
