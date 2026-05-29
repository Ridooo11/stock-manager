import { useEffect, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { CheckCircle, XCircle } from 'lucide-react'
import { exchangeCode, verifyMLOAuthState } from '../../lib/api/ml'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ML_CONNECTION_KEY } from '../../hooks/useML'

export default function MLCallbackPage() {
  const [params]  = useSearchParams()
  const navigate  = useNavigate()
  const qc        = useQueryClient()
  const triggered = useRef(false)

  const mutation = useMutation({
    mutationFn: (code: string) => exchangeCode(code),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ML_CONNECTION_KEY })
      setTimeout(() => navigate('/configuracion'), 2000)
    },
  })

  const { mutate } = mutation

  useEffect(() => {
    if (triggered.current) return
    triggered.current = true

    const code  = params.get('code')
    const state = params.get('state')
    const error = params.get('error')

    if (error || !code) return

    if (!verifyMLOAuthState(state)) {
      mutation.reset()
      return
    }

    mutate(code)
  }, [mutate, params])

  const errorMsg = params.get('error')
    ?? (mutation.error instanceof Error ? mutation.error.message : null)
    ?? 'No se recibió el código de autorización'

  return (
    <div style={{
      height: '100vh', display: 'grid', placeItems: 'center',
      background: 'var(--bg)',
    }}>
      <div style={{
        background: 'var(--bg-elevated)', border: '1px solid var(--border)',
        borderRadius: 12, padding: '40px 48px', textAlign: 'center',
        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16,
        minWidth: 340,
      }}>
        {mutation.isPending && (
          <>
            <div className="spin" style={{
              width: 32, height: 32,
              border: '3px solid var(--border)',
              borderTopColor: 'var(--accent)',
              borderRadius: '999px',
            }} />
            <p style={{ fontWeight: 600, fontSize: 15 }}>Conectando con MercadoLibre...</p>
            <p className="small muted">Intercambiando tokens de acceso</p>
          </>
        )}
        {mutation.isSuccess && (
          <>
            <CheckCircle size={40} style={{ color: 'var(--success)' }} />
            <p style={{ fontWeight: 600, fontSize: 15 }}>¡Conectado exitosamente!</p>
            <p className="small muted">Redirigiendo a Configuración...</p>
          </>
        )}
        {(mutation.isError || (!params.get('code') && !mutation.isPending)) && (
          <>
            <XCircle size={40} style={{ color: 'var(--danger)' }} />
            <p style={{ fontWeight: 600, fontSize: 15 }}>Error al conectar</p>
            <p className="small muted">{errorMsg}</p>
            <button className="btn btn-default" onClick={() => navigate('/configuracion')}>
              Volver a Configuración
            </button>
          </>
        )}
      </div>
    </div>
  )
}
