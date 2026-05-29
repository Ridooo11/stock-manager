import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './hooks/useAuth'
import { puede } from './lib/permissions'
import type { Permiso } from './lib/permissions'
import AppShell from './components/shell/AppShell'
import ToastStack from './components/shell/ToastStack'
// Login eager: it's the initial entry point for unauthenticated users
import LoginPage from './pages/Login'

// All authenticated pages are lazy — each becomes a separate JS chunk
const DashboardPage       = lazy(() => import('./pages/Dashboard'))
const ProductosPage       = lazy(() => import('./pages/Productos'))
const ProductoDetallePage = lazy(() => import('./pages/ProductoDetalle'))
const StockPage           = lazy(() => import('./pages/Stock'))
const VentasPage          = lazy(() => import('./pages/Ventas'))
const VentaNuevaPage      = lazy(() => import('./pages/VentaNueva'))
const MLPublicacionesPage = lazy(() => import('./pages/ml/Publicaciones'))
const MLOrdenesPage       = lazy(() => import('./pages/ml/Ordenes'))
const MLPreguntasPage     = lazy(() => import('./pages/ml/Preguntas'))
const MLLogsPage          = lazy(() => import('./pages/ml/Logs'))
const MLCallbackPage      = lazy(() => import('./pages/ml/Callback'))
const ReportesPage        = lazy(() => import('./pages/Reportes'))
const UsuariosPage        = lazy(() => import('./pages/Usuarios'))
const ConfiguracionPage   = lazy(() => import('./pages/Configuracion'))

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { session, loading } = useAuth()
  if (loading) return <div style={{ height: '100vh' }} />
  if (!session) return <Navigate to="/login" replace />
  return <>{children}</>
}

function RequireRole({ permiso, children }: { permiso: Permiso; children: React.ReactNode }) {
  const { role, loading } = useAuth()
  if (loading) return <div style={{ height: '100vh' }} />
  if (!puede(role, permiso)) return <Navigate to="/dashboard" replace />
  return <>{children}</>
}

// Blank placeholder shown while a lazy page chunk is downloading.
// Keeps the shell (sidebar + topbar) visible so there's no layout flash.
function PageFallback() {
  return <div style={{ flex: 1 }} />
}

export default function App() {
  return (
    <>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        {/* El callback ML requiere sesión activa */}
        <Route
          path="/*"
          element={
            <RequireAuth>
              <AppShell>
                <Suspense fallback={<PageFallback />}>
                  <Routes>
                    <Route path="/" element={<Navigate to="/dashboard" replace />} />
                    <Route path="/dashboard"          element={<DashboardPage />} />
                    <Route path="/productos"          element={<ProductosPage />} />
                    <Route path="/productos/nuevo"    element={<ProductoDetallePage />} />
                    <Route path="/productos/:id"      element={<ProductoDetallePage />} />
                    <Route path="/stock"              element={<StockPage />} />
                    <Route path="/ventas"             element={<VentasPage />} />
                    <Route path="/ventas/nueva"       element={<VentaNuevaPage />} />
                    <Route path="/ml/callback"      element={<MLCallbackPage />} />
                    <Route path="/ml/publicaciones" element={<RequireRole permiso="gestionar_publicaciones_ml"><MLPublicacionesPage /></RequireRole>} />
                    <Route path="/ml/ordenes"       element={<MLOrdenesPage />} />
                    <Route path="/ml/preguntas"     element={<MLPreguntasPage />} />
                    <Route path="/ml/logs"          element={<RequireRole permiso="gestionar_publicaciones_ml"><MLLogsPage /></RequireRole>} />
                    <Route path="/reportes"           element={<RequireRole permiso="ver_reportes"><ReportesPage /></RequireRole>} />
                    <Route path="/usuarios"           element={<RequireRole permiso="administrar_usuarios"><UsuariosPage /></RequireRole>} />
                    <Route path="/configuracion"      element={<RequireRole permiso="gestionar_publicaciones_ml"><ConfiguracionPage /></RequireRole>} />
                  </Routes>
                </Suspense>
              </AppShell>
            </RequireAuth>
          }
        />
      </Routes>
      <ToastStack />
    </>
  )
}
