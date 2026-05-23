import { ExternalLink, CheckCircle, XCircle, RefreshCw } from 'lucide-react'
import { useMLConnection, useDisconnectML } from '../hooks/useML'
import { getMLAuthUrl } from '../lib/api/ml'
import { useUI } from '../hooks/useUI'
import { getErrorMessage } from '../lib/formatters'
import { formatDateTime } from '../lib/formatters'

export default function ConfiguracionPage() {
  const { pushToast } = useUI()
  const { data: conn, isLoading } = useMLConnection()
  const disconnect = useDisconnectML()

  async function handleDisconnect() {
    try {
      await disconnect.mutateAsync()
      pushToast({ type: 'success', title: 'Desconectado', body: 'MercadoLibre desvinculado correctamente.' })
    } catch (e) {
      pushToast({ type: 'error', title: 'Error', body: getErrorMessage(e) })
    }
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Configuración</h1>
          <p className="page-subtitle">Integraciones y ajustes del sistema</p>
        </div>
      </div>

      <div className="col gap-4" style={{ maxWidth: 680 }}>

        {/* MercadoLibre */}
        <div className="card">
          <div className="card-header">
            <div className="row gap-2">
              <div style={{
                width: 28, height: 28, borderRadius: 6,
                background: 'var(--ml)', display: 'grid', placeItems: 'center',
                fontSize: 13, fontWeight: 700, color: 'var(--ml-text)',
                fontFamily: 'var(--font-mono)',
              }}>ML</div>
              <p className="card-title">MercadoLibre</p>
            </div>
            {!isLoading && conn?.connected && (
              <span className="badge success"><span className="dot" />Conectado</span>
            )}
            {!isLoading && !conn?.connected && (
              <span className="badge danger"><span className="dot" />Desconectado</span>
            )}
          </div>
          <div className="card-body col gap-4">
            {isLoading ? (
              <p className="small muted">Verificando conexión...</p>
            ) : conn?.connected ? (
              <>
                <div className="grid grid-2 gap-3">
                  <div>
                    <div className="tiny muted">Cuenta conectada</div>
                    <div className="small fw-500 mono" style={{ marginTop: 4 }}>{conn.nickname}</div>
                  </div>
                  <div>
                    <div className="tiny muted">Token expira</div>
                    <div className="small fw-500" style={{ marginTop: 4 }}>
                      {conn.expires_at ? formatDateTime(conn.expires_at) : '—'}
                    </div>
                  </div>
                </div>
                <div className="row gap-2">
                  <CheckCircle size={14} style={{ color: 'var(--success)' }} />
                  <span className="small" style={{ color: 'var(--accent-text)' }}>
                    La integración está activa. El token se renueva automáticamente.
                  </span>
                </div>
                <div className="row gap-2">
                  <button
                    className="btn btn-default"
                    onClick={() => window.location.href = getMLAuthUrl()}
                  >
                    <RefreshCw size={13} />Reconectar
                  </button>
                  <button
                    className="btn btn-default"
                    style={{ color: 'var(--danger-text)' }}
                    onClick={handleDisconnect}
                    disabled={disconnect.isPending}
                  >
                    <XCircle size={13} />Desconectar
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="small" style={{ color: 'var(--text-2)', lineHeight: 1.6 }}>
                  Vinculá tu cuenta de MercadoLibre para sincronizar publicaciones,
                  importar órdenes y gestionar preguntas directamente desde el sistema.
                </p>
                <button
                  className="btn btn-accent"
                  style={{ alignSelf: 'flex-start' }}
                  onClick={() => window.location.href = getMLAuthUrl()}
                >
                  <ExternalLink size={13} />Conectar con MercadoLibre
                </button>
              </>
            )}
          </div>
        </div>

      </div>
    </div>
  )
}
