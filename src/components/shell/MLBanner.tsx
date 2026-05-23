import { AlertTriangle, RefreshCw, X } from 'lucide-react'
import { useUI } from '../../hooks/useUI'

export default function MLBanner() {
  const { mlStatus, setMlStatus, pushToast } = useUI()

  if (mlStatus === 'ok') return null

  function handleReconnect() {
    setMlStatus('syncing')
    setTimeout(() => {
      setMlStatus('ok')
      pushToast({ type: 'success', title: 'Conexión restablecida', body: 'MercadoLibre sincronizó correctamente.' })
    }, 2500)
  }

  if (mlStatus === 'syncing') {
    return (
      <div className="banner info">
        <RefreshCw size={14} className="spin" />
        <span>Sincronizando con MercadoLibre...</span>
      </div>
    )
  }

  return (
    <div className="banner danger">
      <AlertTriangle size={14} />
      <span>MercadoLibre desconectado. Las publicaciones y órdenes no se están sincronizando.</span>
      <div className="banner-actions">
        <button className="banner-link" onClick={handleReconnect}>Reconectar</button>
        <button className="btn btn-icon btn-sm btn-ghost" onClick={() => setMlStatus('ok')} style={{ color: 'inherit' }}>
          <X size={13} />
        </button>
      </div>
    </div>
  )
}
