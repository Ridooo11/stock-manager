import { describe, it, expect, vi } from 'vitest'
import {
  fetchVentasPorPeriodo,
  fetchStockCritico,
  fetchMovimientosFiltrados,
  fetchPreguntasPendientes,
  fetchPublicacionesMLReporte,
} from './reportes'

vi.mock('../supabase', () => ({
  supabase: {
    from: vi.fn(() => ({
      select: vi.fn().mockReturnThis(),
      gte:    vi.fn().mockReturnThis(),
      lte:    vi.fn().mockReturnThis(),
      eq:     vi.fn().mockReturnThis(),
      in:     vi.fn().mockReturnThis(),
      order:  vi.fn().mockReturnThis(),
      limit:  vi.fn().mockReturnThis(),
      filter: vi.fn().mockReturnThis(),
      then:   vi.fn(),
    })),
  },
}))

vi.mock('./ml', () => ({
  fetchMLPublicaciones: vi.fn(),
  fetchMLOrdenes:       vi.fn(),
  fetchMLPreguntas:     vi.fn(),
}))

import { supabase } from '../supabase'
import * as mlApi from './ml'

function mockSupabaseResult(data: unknown[], error: null | Error = null) {
  const chain: any = {
    select: vi.fn().mockReturnThis(),
    gte:    vi.fn().mockReturnThis(),
    lte:    vi.fn().mockReturnThis(),
    eq:     vi.fn().mockReturnThis(),
    in:     vi.fn().mockReturnThis(),
    order:  vi.fn().mockReturnThis(),
    limit:  vi.fn().mockReturnThis(),
    filter: vi.fn().mockReturnThis(),
  }
  chain[Symbol.iterator] = undefined
  // Resolve on await
  Object.defineProperty(chain, 'then', {
    get() { return (resolve: Function) => resolve({ data, error }) },
  })
  vi.mocked(supabase.from).mockReturnValue(chain)
}

describe('fetchVentasPorPeriodo', () => {
  it('retorna array mapeado desde supabase', async () => {
    const raw = [{
      id: '1', numero: 'V-001', canal: 'deposito', cliente: null,
      vendedor_id: 'u1', vendedor_nombre: 'Ana', metodo_pago: 'efectivo',
      subtotal: 1000, descuento: 0, total: 1000, estado: 'completada',
      ml_order_id: null, creado_en: '2026-05-01T10:00:00Z',
      venta_items: [],
    }]
    mockSupabaseResult(raw)

    const result = await fetchVentasPorPeriodo(new Date('2026-05-01'), new Date('2026-05-31'))

    expect(Array.isArray(result)).toBe(true)
    expect(result[0]).toMatchObject({ id: '1', canal: 'deposito', total: 1000 })
    expect(Array.isArray(result[0].items)).toBe(true)
  })

  it('retorna array vacío si supabase devuelve null', async () => {
    mockSupabaseResult([])
    const result = await fetchVentasPorPeriodo(new Date('2026-05-01'), new Date('2026-05-31'))
    expect(result).toEqual([])
  })
})

describe('fetchStockCritico', () => {
  it('filtra solo productos con stock_actual <= stock_minimo', async () => {
    const raw = [
      { id: '1', nombre: 'A', sku: 'A1', stock_actual: 2, stock_minimo: 5, activo: true, categoria: 'X' },
      { id: '2', nombre: 'B', sku: 'B1', stock_actual: 10, stock_minimo: 5, activo: true, categoria: 'X' },
      { id: '3', nombre: 'C', sku: 'C1', stock_actual: 0, stock_minimo: 3, activo: true, categoria: 'X' },
    ]
    mockSupabaseResult(raw)

    const result = await fetchStockCritico()

    expect(result.map((p) => p.id)).toEqual(['1', '3'])
  })

  it('no incluye productos con stock mayor al mínimo', async () => {
    mockSupabaseResult([
      { id: '1', nombre: 'OK', sku: 'OK1', stock_actual: 20, stock_minimo: 5, activo: true, categoria: 'X' },
    ])
    const result = await fetchStockCritico()
    expect(result).toHaveLength(0)
  })
})

describe('fetchMovimientosFiltrados', () => {
  it('retorna movimientos con usuario y producto mapeados', async () => {
    const raw = [{
      id: 'm1', producto_id: 'p1', tipo: 'entrada', cantidad: 10,
      stock_anterior: 5, stock_final: 15, motivo: 'Recepción',
      usuario_id: 'u1', creado_en: '2026-05-10T08:00:00Z',
      user_profiles: { nombre: 'Carlos' },
      productos: { sku: 'SKU-001', nombre: 'Producto A' },
    }]
    mockSupabaseResult(raw)

    const result = await fetchMovimientosFiltrados()

    expect(result[0]).toMatchObject({
      id: 'm1',
      usuario_nombre: 'Carlos',
      producto_nombre: 'Producto A',
      producto_sku: 'SKU-001',
    })
  })

  it('retorna array vacío si no hay movimientos', async () => {
    mockSupabaseResult([])
    const result = await fetchMovimientosFiltrados({ tipos: ['entrada'] })
    expect(result).toEqual([])
  })
})

describe('fetchPreguntasPendientes', () => {
  it('cuenta solo preguntas con status UNANSWERED', async () => {
    vi.mocked(mlApi.fetchMLPreguntas).mockResolvedValue([
      { id: '1', ml_question_id: 'q1', status: 'UNANSWERED' } as any,
      { id: '2', ml_question_id: 'q2', status: 'ANSWERED' } as any,
      { id: '3', ml_question_id: 'q3', status: 'UNANSWERED' } as any,
    ])

    const count = await fetchPreguntasPendientes()
    expect(count).toBe(2)
  })

  it('retorna 0 si no hay preguntas pendientes', async () => {
    vi.mocked(mlApi.fetchMLPreguntas).mockResolvedValue([
      { id: '1', ml_question_id: 'q1', status: 'ANSWERED' } as any,
    ])
    const count = await fetchPreguntasPendientes()
    expect(count).toBe(0)
  })
})

describe('fetchPublicacionesMLReporte', () => {
  it('delega a fetchMLPublicaciones', async () => {
    const mockItems = [{ id: 'MLA1', title: 'Producto', price: 1000, available_quantity: 5, status: 'active' as const, health: 0.9, permalink: '', thumbnail: '', sold_quantity: 3 }]
    vi.mocked(mlApi.fetchMLPublicaciones).mockResolvedValue(mockItems)

    const result = await fetchPublicacionesMLReporte()
    expect(result).toEqual(mockItems)
    expect(mlApi.fetchMLPublicaciones).toHaveBeenCalledOnce()
  })
})
