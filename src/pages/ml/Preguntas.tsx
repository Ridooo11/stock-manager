import { useState } from 'react'
import { MessageSquare, RefreshCw, AlertTriangle, Send } from 'lucide-react'
import { useMLPreguntas, useResponderPregunta } from '../../hooks/useML'
import { useUI } from '../../hooks/useUI'
import { formatDateTime, getErrorMessage } from '../../lib/formatters'
import type { MLPregunta } from '../../lib/api/ml'

function ResponderModal({ pregunta, onClose }: { pregunta: MLPregunta; onClose: () => void }) {
  const { pushToast } = useUI()
  const mutation = useResponderPregunta()
  const [texto, setTexto] = useState('')

  async function enviar() {
    if (!texto.trim()) return
    try {
      await mutation.mutateAsync({ id: pregunta.id, text: texto.trim() })
      pushToast({ type: 'success', title: 'Respuesta enviada' })
      onClose()
    } catch (e) {
      pushToast({ type: 'error', title: 'Error al responder', body: getErrorMessage(e) })
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-icon info"><MessageSquare size={16} /></div>
          <div>
            <p className="modal-title">Responder pregunta</p>
            <p className="modal-desc">Comprador: {pregunta.from.id}</p>
          </div>
        </div>
        <div className="modal-body col gap-3">
          <div style={{ padding: 12, background: 'var(--bg-subtle)', borderRadius: 6, fontSize: 13 }}>
            {pregunta.text}
          </div>
          <div className="field">
            <label className="field-label">Tu respuesta</label>
            <textarea
              className="textarea"
              rows={3}
              placeholder="Escribí tu respuesta..."
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              autoFocus
            />
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-default" onClick={onClose} disabled={mutation.isPending}>Cancelar</button>
          <button
            className="btn btn-accent"
            onClick={enviar}
            disabled={mutation.isPending || !texto.trim()}
          >
            {mutation.isPending ? 'Enviando...' : <><Send size={13} />Enviar</>}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function MLPreguntasPage() {
  const { data: preguntas = [], isLoading, isError, error, refetch } = useMLPreguntas()
  const [respondiendo, setRespondiendo] = useState<MLPregunta | null>(null)

  const sinResponder = preguntas.filter((p) => p.status === 'UNANSWERED')
  const respondidas  = preguntas.filter((p) => p.status === 'ANSWERED')

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Preguntas</h1>
          <p className="page-subtitle">Preguntas de compradores en MercadoLibre</p>
        </div>
        <button className="btn btn-default" onClick={() => refetch()}>
          <RefreshCw size={13} />Actualizar
        </button>
      </div>

      {isError && (
        <div className="banner danger mb-4" style={{ borderRadius: 8 }}>
          <AlertTriangle size={14} />
          <span><strong>Error:</strong> {error instanceof Error ? error.message : 'Error desconocido'}</span>
        </div>
      )}

      <div className="grid grid-3 gap-3 mb-4">
        <div className="stat">
          <div className="stat-label">Sin responder</div>
          <div className="stat-value" style={{ color: sinResponder.length > 0 ? 'var(--warning-text)' : undefined }}>
            {isLoading ? '—' : sinResponder.length}
          </div>
        </div>
        <div className="stat">
          <div className="stat-label">Respondidas</div>
          <div className="stat-value">{isLoading ? '—' : respondidas.length}</div>
        </div>
        <div className="stat">
          <div className="stat-label">Total</div>
          <div className="stat-value">{isLoading ? '—' : preguntas.length}</div>
        </div>
      </div>

      <div className="table-wrap">
        {isLoading ? (
          <div className="empty"><p className="muted small">Cargando preguntas...</p></div>
        ) : preguntas.length === 0 ? (
          <div className="empty">
            <div className="empty-icon"><MessageSquare size={18} /></div>
            <p className="empty-title">Sin preguntas</p>
            <p className="small muted">No hay preguntas en tu cuenta ML.</p>
          </div>
        ) : (
          <table className="tbl">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Pregunta</th>
                <th>Estado</th>
                <th style={{ width: 120 }} />
              </tr>
            </thead>
            <tbody>
              {preguntas.map((p) => (
                <tr key={p.id}>
                  <td className="mono small t-3" style={{ whiteSpace: 'nowrap' }}>
                    {formatDateTime(p.date_created)}
                  </td>
                  <td>
                    <div className="small fw-500" style={{ marginBottom: 2 }}>{p.text}</div>
                    {p.answer && (
                      <div className="tiny muted" style={{ fontStyle: 'italic' }}>
                        ↳ {p.answer.text}
                      </div>
                    )}
                  </td>
                  <td>
                    {p.status === 'UNANSWERED'
                      ? <span className="badge warning"><span className="dot" />Sin responder</span>
                      : p.status === 'ANSWERED'
                      ? <span className="badge success"><span className="dot" />Respondida</span>
                      : <span className="badge"><span className="dot" />Cerrada</span>
                    }
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    {p.status === 'UNANSWERED' && (
                      <button
                        className="btn btn-accent btn-sm"
                        onClick={() => setRespondiendo(p)}
                      >
                        <MessageSquare size={12} />Responder
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {respondiendo && (
        <ResponderModal pregunta={respondiendo} onClose={() => setRespondiendo(null)} />
      )}
    </div>
  )
}
