# Stock Manager

Sistema de gestión de stock e inventario con integración a MercadoLibre. Permite administrar productos, registrar ventas, controlar movimientos de stock y gestionar publicaciones, órdenes y preguntas de ML desde un único panel.

## Alcance

- Gestión de productos con SKU, categoría, proveedor, costo y precio
- Control de stock con historial de movimientos (entradas, salidas, ajustes, devoluciones)
- Registro de ventas por depósito y por MercadoLibre
- Integración con MercadoLibre: publicaciones, órdenes y preguntas
- Reportes de ventas y movimientos
- Gestión de usuarios con roles (admin, vendedor, depósito)

## Stack

- **Frontend:** React 19, TypeScript, Vite
- **Backend:** Supabase (PostgreSQL + Auth + Edge Functions)
- **Estado del servidor:** TanStack Query
- **Routing:** React Router v7
- **Forms:** React Hook Form + Zod
- **UI:** CSS custom, Lucide React, Recharts

---

## Requisitos previos

- Node.js 18+
- pnpm
- Cuenta en [Supabase](https://supabase.com)
- Aplicación registrada en [MercadoLibre Developers](https://developers.mercadolibre.com.ar)

---

## Setup del frontend

### 1. Instalar dependencias

```bash
pnpm install
```

### 2. Variables de entorno

```bash
cp .env.example .env.local
```

Completá los valores en `.env.local`:

| Variable | Dónde encontrarla |
|---|---|
| `VITE_SUPABASE_URL` | Supabase Dashboard → Settings → API → Project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase Dashboard → Settings → API → anon/public key |
| `VITE_ML_CLIENT_ID` | ML Developers → tu app → Credentials |
| `VITE_ML_REDIRECT_URI` | La URL donde va a caer el callback OAuth (`http://localhost:5173/ml/callback` en desarrollo) |

### 3. Levantar

```bash
pnpm dev
```

---

## Setup de Supabase

### 1. Crear el proyecto

1. Entrá a [supabase.com](https://supabase.com) y creá un nuevo proyecto.
2. Elegí una región cercana y anotá la contraseña de la base de datos (la vas a necesitar si usás el CLI).

### 2. Ejecutar el schema

En el dashboard: **SQL Editor → New query**, pegá el contenido completo de `supabase/schema.sql` y ejecutá.

Esto crea todas las tablas, funciones, triggers, políticas RLS e índices en un solo paso.

> Si querés cargar datos de ejemplo para probar, ejecutá `supabase/seed.sql` **después** del schema. Requiere tener al menos un usuario admin creado.

### 3. Configurar autenticación

En **Authentication → Providers → Email**:

- Desactivá **Confirm email** si no querés verificación de correo en desarrollo.

En **Authentication → URL Configuration**:

- Agregá tu dominio a **Redirect URLs** (ej: `http://localhost:5173/**`)

### 4. Crear el primer usuario admin

1. En **Authentication → Users → Add user**, creá el usuario con email y contraseña.
2. Copiá el UUID que aparece en la tabla.
3. En **SQL Editor**, ejecutá (reemplazando los valores):

```sql
INSERT INTO user_profiles (id, email, nombre, role)
VALUES (
  'UUID-del-usuario',
  'admin@tudominio.com',
  'Administrador',
  'admin'
)
ON CONFLICT (id) DO UPDATE SET role = 'admin';
```

> Los usuarios creados después vía el panel de la app van a tener rol `vendedor` por defecto. Solo un admin puede cambiar roles desde la app.

### 5. Crear las Edge Functions

Las Edge Functions no se deployean con el CLI — se crean directamente desde el dashboard en **Edge Functions → New Function**.

---

#### `ml-oauth`

Maneja el flujo OAuth con MercadoLibre (intercambio de código por tokens).

- **Nombre:** `ml-oauth`
- **Código:** copiar y pegar el contenido de `supabase/functions/ml-oauth/index.ts`
- **Verify JWT:** **desactivado** — el callback de OAuth puede llegar sin sesión activa

---

#### `ml-proxy`

Proxea todas las llamadas a `api.mercadolibre.com` desde el servidor para evitar bloqueos CORS del browser.

- **Nombre:** `ml-proxy`
- **Código:** copiar y pegar el contenido de `supabase/functions/ml-proxy/index.ts`
- **Verify JWT:** **activado** (default) — solo usuarios autenticados pueden usarlo

---

### 6. Configurar los secrets de las Edge Functions

En **Edge Functions → Manage secrets**, agregá los siguientes secrets. Son compartidos por ambas funciones.

| Secret | Valor |
|---|---|
| `ML_CLIENT_ID` | Client ID de tu app en ML Developers |
| `ML_CLIENT_SECRET` | Client Secret de tu app en ML Developers |
| `ML_REDIRECT_URL` | La misma URL que `VITE_ML_REDIRECT_URI` |

> Los secrets `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` los inyecta Supabase automáticamente — no hace falta agregarlos.

---

## Setup de MercadoLibre

1. En [ML Developers](https://developers.mercadolibre.com.ar), creá una aplicación.
2. En la configuración de la app:
   - **Redirect URI:** la misma que `VITE_ML_REDIRECT_URI`
   - **Scopes:** `read`, `write`, `offline_access`
3. Copiá el **Client ID** y **Client Secret** para usarlos en las variables de entorno y secrets de Supabase.

Una vez configurado todo, la conexión con ML se hace desde la app en **Configuración → MercadoLibre**.

---

## Estructura del repositorio

```
├── src/
│   ├── components/       # Componentes reutilizables y shell de la app
│   ├── hooks/            # React Query hooks
│   ├── lib/              # Clientes de Supabase y ML API
│   ├── pages/            # Páginas por módulo
│   │   └── ml/           # Publicaciones, Órdenes, Preguntas, Logs, Callback
│   ├── styles/           # CSS modular por componente
│   └── types/            # Tipos globales de TypeScript
├── supabase/
│   ├── functions/
│   │   ├── ml-oauth/     # Edge Function: OAuth con MercadoLibre
│   │   └── ml-proxy/     # Edge Function: Proxy de la API de ML
│   ├── schema.sql        # Schema completo de la base de datos
│   └── seed.sql          # Datos de ejemplo (opcional)
└── .env.example          # Variables de entorno requeridas
```

---

## Notas

- Los tokens de MercadoLibre se guardan en `ml_tokens` (una sola fila, `id = 1`). Una cuenta ML por instancia.
- Las publicaciones gratuitas de ML no permiten cambiar el precio vía API. Se requiere tipo Clásica o Premium.
- Las Edge Functions usan `SUPABASE_SERVICE_ROLE_KEY` internamente para saltear RLS — nunca exponer ese key en el frontend.
