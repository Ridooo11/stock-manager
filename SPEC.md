# SPEC — Módulo Reportes

## 1. Objetivo

Proveer al equipo (admin, vendedor, depósito) un módulo de visualización de datos históricos y en tiempo real que integre ventas locales, movimientos de stock y actividad de MercadoLibre. Permite tomar decisiones operativas rápidas y exportar reportes formales en Excel y PDF.

**Usuarios:** todos los roles (admin · vendedor · depósito).  
**Acceso:** menú lateral, ruta `/reportes`.

---

## 2. Vistas (tabs dentro de /reportes)

### 2.1 Ventas por período
- Selector de rango: Hoy / Esta semana / Este mes / Rango personalizado (date picker)
- KPI cards: Total ARS, Cantidad de ventas, Ticket promedio, Canal dominante
- Gráfico de barras apiladas (Recharts `BarChart`): depósito vs. MercadoLibre por día
- Tabla detalle: número de venta, fecha, canal, cliente, vendedor, método de pago, total
- Filtros: canal (depósito | mercadolibre | todos), vendedor (solo admin)
- Export: botón Excel (descarga `.xlsx`) y botón PDF

### 2.2 Stock crítico
- Lista de productos con `stock_actual <= stock_minimo`
- Columnas: SKU, nombre, categoría, stock actual, stock mínimo, diferencia, estado ML
- Ordenable por diferencia (más crítico primero)
- Badge de alerta por nivel: rojo (stock 0), naranja (≤ mínimo), amarillo (≤ mínimo × 1.5)
- Sin filtros de fecha (estado actual)
- Export: Excel y PDF

### 2.3 Movimientos de stock
- Filtros: producto (búsqueda por nombre/SKU), tipo (entrada|salida|ajuste|venta|devolución), rango de fechas
- Tabla: fecha, producto, SKU, tipo, cantidad, stock anterior, stock final, usuario, motivo
- Totales por tipo al pie de la tabla
- Export: Excel y PDF

### 2.4 Performance MercadoLibre
- KPI cards: publicaciones activas, pausadas, cerradas, preguntas sin responder, órdenes del período
- Gráfico de torta (`PieChart`): distribución de estados de publicaciones
- Tabla de publicaciones: nombre, SKU, precio ML, stock, estado, visitas 7d, salud
- Tabla de órdenes del período: fecha, producto, comprador, cantidad, total, neto, estado
- Selector de período para órdenes: igual al de ventas
- Export: Excel y PDF (solo la vista activa)

---

## 3. Estructura de archivos

```
src/
├── pages/
│   └── Reportes.tsx                    # Shell con tabs de navegación interna
├── pages/reportes/
│   ├── VentasPeriodo.tsx
│   ├── StockCritico.tsx
│   ├── MovimientosStock.tsx
│   └── PerformanceML.tsx
├── lib/api/
│   └── reportes.ts                     # Queries Supabase específicas de reportes
├── hooks/
│   └── useReportes.ts                  # TanStack Query hooks para cada sección
└── lib/
    └── exporters.ts                    # xlsx + jspdf helpers (exportToExcel, exportToPDF)
```

---

## 4. API / Queries Supabase

| Función | Tabla(s) | Descripción |
|---|---|---|
| `fetchVentasPorPeriodo(desde, hasta)` | `ventas` + `venta_items` | Ventas con items en rango |
| `fetchStockCritico()` | `productos` | Productos donde `stock_actual <= stock_minimo` |
| `fetchMovimientos(filtros)` | `movimientos` | Historial filtrable |
| `fetchOrdenesML(desde, hasta)` | `ordenes_ml` | Órdenes ML en rango |
| `fetchPublicacionesML()` | `publicaciones_ml` | Estado actual de publicaciones |

Todas las queries usan **TanStack Query v5** con `staleTime: 5 * 60 * 1000`.

---

## 5. Librerías nuevas (a agregar)

| Paquete | Uso | Por qué |
|---|---|---|
| `xlsx` (SheetJS) | Export Excel | Estándar, sin deps externas |
| `jspdf` + `jspdf-autotable` | Export PDF | Tablas PDF sin headless browser |

Instalar con: `pnpm add xlsx jspdf jspdf-autotable && pnpm add -D vitest @vitest/ui`

---

## 6. Code style

- **TypeScript estricto** — sin `any`, tipar todo con tipos de `src/types/index.ts`
- **CSS Modules** — un `.module.css` por componente de página; variables del sistema (`--color-*`, `--space-*`)
- **Sin comentarios** en código, salvo invariantes no obvias
- **Recharts** para todos los gráficos — ya instalado, no agregar otras librerías de charts
- Los `hooks/useReportes.ts` solo orquestan queries; la lógica de transformación va en `lib/api/reportes.ts`
- Permisos: el filtro por vendedor (vista Ventas) se muestra solo si `profile.role === 'admin'`

---

## 7. Testing

- Tests de integración en `lib/api/reportes.ts` con datos reales de Supabase (staging)
- Tests de componente para la lógica de filtros y exportación con Vitest
- Criterio de aceptación mínimo: cada función de `reportes.ts` tiene al menos un test que valida el shape de datos retornados

---

## 8. Fronteras (Boundaries)

### Siempre hacer
- Respetar tema claro/oscuro con `data-theme` y variables CSS del sistema
- Formatear montos con `formatARS()` de `lib/formatters.ts`
- Manejar estados de carga (`isLoading`) y error en cada vista
- El export genera solo los datos de la vista activa y el período seleccionado

### Preguntar antes de hacer
- Agregar cualquier librería que no esté en este spec
- Modificar tablas de Supabase o agregar columnas
- Cambiar el diseño de tabs si difiere del design handoff

### Nunca hacer
- Exponer datos de un vendedor a otro vendedor (solo admin ve todos)
- Incluir ventas `estado = 'anulada'` en los totales de ingresos
- Exportar datos de un rango diferente al seleccionado en pantalla
- Usar `any` en TypeScript

---

## 9. Criterios de aceptación

| # | Criterio |
|---|---|
| AC-01 | Cada tab carga datos reales desde Supabase (sin mocks) |
| AC-02 | El selector de período filtra correctamente ventas y órdenes ML |
| AC-03 | Stock crítico muestra solo productos con `stock_actual <= stock_minimo` |
| AC-04 | Export Excel descarga `.xlsx` con headers en español y datos del período activo |
| AC-05 | Export PDF genera documento con título, fecha de generación y tabla formateada |
| AC-06 | Un vendedor no puede ver el filtro por otros vendedores |
| AC-07 | Tema oscuro renderiza gráficos con colores del sistema (no hardcodeados) |
| AC-08 | Pantalla de carga y mensaje de error presentes en las 4 vistas |
