export type Role = 'admin' | 'vendedor' | 'deposito'

export type MLStatus = 'ok' | 'error' | 'syncing'

export type ToastType = 'success' | 'error' | 'warning' | 'info'

export interface Toast {
  id: number
  type: ToastType
  title: string
  body?: string
  leaving?: boolean
}

export interface Notificacion {
  id: string
  tipo: ToastType
  titulo: string
  descripcion: string
  leida: boolean
  creadaEn: string
}

export interface UserProfile {
  id: string
  email: string
  nombre: string
  role: Role
}

export interface Producto {
  id: string
  nombre: string
  sku: string
  ean?: string
  categoria: string
  proveedor?: string
  descripcion?: string
  ubicacion?: string
  stock_actual: number
  stock_minimo: number
  costo: number
  precio: number
  activo: boolean
  ml_item_id?: string
  ml_precio?: number
  ml_estado?: 'active' | 'paused' | 'closed'
  ml_sync_auto?: boolean
  ml_pausa_sin_stock?: boolean
  foto_url?: string
  creado_en: string
  actualizado_en: string
}

export type TipoMovimiento = 'entrada' | 'salida' | 'ajuste' | 'venta' | 'devolucion'

export interface Movimiento {
  id: string
  producto_id: string
  producto_nombre?: string
  producto_sku?: string
  tipo: TipoMovimiento
  cantidad: number
  stock_anterior: number
  stock_final: number
  motivo?: string
  usuario_id: string
  usuario_nombre?: string
  creado_en: string
}

export type MetodoPago = 'efectivo' | 'tarjeta' | 'transferencia' | 'cuenta_corriente'
export type CanalVenta = 'deposito' | 'mercadolibre'
export type EstadoVenta = 'completada' | 'anulada' | 'pendiente'

export interface VentaItem {
  producto_id: string
  producto_nombre: string
  producto_sku: string
  cantidad: number
  precio_unitario: number
  subtotal: number
}

export interface Venta {
  id: string
  numero: string
  canal: CanalVenta
  cliente?: string
  vendedor_id: string
  vendedor_nombre?: string
  metodo_pago: MetodoPago
  items: VentaItem[]
  subtotal: number
  descuento: number
  total: number
  estado: EstadoVenta
  motivo_anulacion?: string
  ml_order_id?: string
  creado_en: string
}

export type EstadoOrdenML = 'pending' | 'paid' | 'ready_to_ship' | 'shipped' | 'delivered' | 'cancelled'

export interface OrdenML {
  id: string
  ml_order_id: string
  producto_id?: string
  producto_nombre: string
  producto_sku?: string
  comprador_nombre: string
  comprador_reputacion?: string
  cantidad: number
  precio_unitario: number
  total: number
  comision: number
  costo_envio: number
  neto: number
  estado: EstadoOrdenML
  envio_tipo?: string
  envio_cp?: string
  creado_en: string
}

export interface PreguntaML {
  id: string
  ml_question_id: string
  producto_id?: string
  producto_nombre: string
  producto_sku?: string
  comprador_nombre: string
  texto: string
  respuesta?: string
  respondida: boolean
  creado_en: string
}

export interface LogML {
  id: string
  tipo: string
  accion: string
  recurso?: string
  estado: 'ok' | 'error'
  detalle?: string
  creado_en: string
}

export interface PublicacionML {
  id: string
  ml_item_id: string
  producto_id?: string
  nombre: string
  sku?: string
  precio_ml: number
  precio_interno?: number
  stock: number
  estado: 'active' | 'paused' | 'closed'
  salud: number
  visitas_7d: number
  catalog_leader?: boolean
  foto_url?: string
}
