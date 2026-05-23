import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  getConnectionStatus,
  disconnectML,
  fetchMLPublicaciones,
  fetchMLOrdenes,
  fetchMLPreguntas,
  responderPregunta,
  pauseMLItem,
  activateMLItem,
  updateMLStock,
  updateMLPrice,
  vincularProductoML,
  desvincularProductoML,
  type MLConnectionStatus,
  type MLItem,
  type MLOrder,
  type MLPregunta,
} from '../lib/api/ml'

export const ML_CONNECTION_KEY    = ['ml-connection']
export const ML_PUBLICACIONES_KEY = ['ml-publicaciones']
export const ML_ORDENES_KEY       = ['ml-ordenes']
export const ML_PREGUNTAS_KEY     = ['ml-preguntas']

export function useMLConnection() {
  return useQuery<MLConnectionStatus>({
    queryKey: ML_CONNECTION_KEY,
    queryFn:  getConnectionStatus,
    staleTime: 1000 * 60 * 5,
  })
}

export function useDisconnectML() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: disconnectML,
    onSuccess: () => qc.invalidateQueries({ queryKey: ML_CONNECTION_KEY }),
  })
}

export function useMLPublicaciones() {
  return useQuery<MLItem[]>({
    queryKey: ML_PUBLICACIONES_KEY,
    queryFn:  fetchMLPublicaciones,
    staleTime: 1000 * 60 * 2,
  })
}

export function useMLOrdenes() {
  return useQuery<MLOrder[]>({
    queryKey: ML_ORDENES_KEY,
    queryFn:  () => fetchMLOrdenes(),
    staleTime: 1000 * 60 * 2,
  })
}

export function useMLPreguntas() {
  return useQuery<MLPregunta[]>({
    queryKey: ML_PREGUNTAS_KEY,
    queryFn:  fetchMLPreguntas,
    staleTime: 1000 * 60,
  })
}

export function useResponderPregunta() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, text }: { id: number; text: string }) => responderPregunta(id, text),
    onSuccess: () => qc.invalidateQueries({ queryKey: ML_PREGUNTAS_KEY }),
  })
}

export function usePauseMLItem() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (itemId: string) => pauseMLItem(itemId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ML_PUBLICACIONES_KEY }),
  })
}

export function useActivateMLItem() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (itemId: string) => activateMLItem(itemId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ML_PUBLICACIONES_KEY }),
  })
}

export function useUpdateMLStock() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ itemId, quantity }: { itemId: string; quantity: number }) =>
      updateMLStock(itemId, quantity),
    onSuccess: () => qc.invalidateQueries({ queryKey: ML_PUBLICACIONES_KEY }),
  })
}

export function useUpdateMLPrice() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ itemId, price }: { itemId: string; price: number }) =>
      updateMLPrice(itemId, price),
    onSuccess: () => qc.invalidateQueries({ queryKey: ML_PUBLICACIONES_KEY }),
  })
}

export function useVincularML() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ productoId, mlItemId }: { productoId: string; mlItemId: string }) =>
      vincularProductoML(productoId, mlItemId),
    onSuccess: (_data, { productoId }) => {
      qc.invalidateQueries({ queryKey: ['productos'] })
      qc.invalidateQueries({ queryKey: ['producto', productoId] })
    },
  })
}

export function useDesvincularML() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (productoId: string) => desvincularProductoML(productoId),
    onSuccess: (_data, productoId) => {
      qc.invalidateQueries({ queryKey: ['productos'] })
      qc.invalidateQueries({ queryKey: ['producto', productoId] })
    },
  })
}
