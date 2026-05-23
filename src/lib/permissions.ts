import type { Role } from '../types'

type Permiso =
  | 'ver_dashboard'
  | 'registrar_ventas'
  | 'anular_ventas'
  | 'crear_editar_productos'
  | 'eliminar_productos'
  | 'ajustes_stock'
  | 'gestionar_publicaciones_ml'
  | 'responder_preguntas_ml'
  | 'ver_reportes'
  | 'administrar_usuarios'

const PERMISOS: Record<Permiso, Role[]> = {
  ver_dashboard:              ['admin', 'vendedor', 'deposito'],
  registrar_ventas:           ['admin', 'vendedor'],
  anular_ventas:              ['admin'],
  crear_editar_productos:     ['admin', 'deposito'],
  eliminar_productos:         ['admin'],
  ajustes_stock:              ['admin', 'deposito'],
  gestionar_publicaciones_ml: ['admin'],
  responder_preguntas_ml:     ['admin', 'vendedor'],
  ver_reportes:               ['admin'],
  administrar_usuarios:       ['admin'],
}

export function puede(role: Role, permiso: Permiso): boolean {
  return PERMISOS[permiso].includes(role)
}

export type { Permiso }
