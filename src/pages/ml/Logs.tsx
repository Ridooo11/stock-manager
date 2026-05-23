import { useQuery } from '@tanstack/react-query'
import { RefreshCw, CheckCircle, XCircle } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { formatDateTime } from '../../lib/formatters'
import type { LogML } from '../../types'

async function fetchLogs(): Promise<LogML[]> {
  const { data, error } = await supabase
    .from('ml_logs')
    .select('*')
    .order('creado_en', { ascending: false })
    .limit(200)
  if (error) throw error
  return data ?? []
}

export default function MLLogsPage() {
  const { data: logs = [], isLoading, refetch } = useQuery<LogML[]>({
    queryKey: ['ml-logs'],
    queryFn:  fetchLogs,
    staleTime: 1000 * 30,
  })

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Logs</h1>
          <p className="page-subtitle">Historial de sincronizaciones con MercadoLibre</p>
        </div>
        <button className="btn btn-default" onClick={() => refetch()}>
          <RefreshCw size={13} />Actualizar
        </button>
      </div>

      <div className="table-wrap">
        {isLoading ? (
          <div className="empty"><p className="muted small">Cargando logs...</p></div>
        ) : logs.length === 0 ? (
          <div className="empty">
            <p className="empty-title">Sin logs</p>
            <p className="small muted">Aún no hay registros de sincronización.</p>
          </div>
        ) : (
          <table className="tbl">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Tipo</th>
                <th>Acción</th>
                <th>Recurso</th>
                <th>Estado</th>
                <th>Detalle</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id}>
                  <td className="mono small t-3" style={{ whiteSpace: 'nowrap' }}>
                    {formatDateTime(log.creado_en)}
                  </td>
                  <td><span className="tag">{log.tipo}</span></td>
                  <td className="small fw-500">{log.accion}</td>
                  <td className="sku">{log.recurso ?? '—'}</td>
                  <td>
                    {log.estado === 'ok'
                      ? <span className="badge success"><CheckCircle size={10} />OK</span>
                      : <span className="badge danger"><XCircle size={10} />Error</span>
                    }
                  </td>
                  <td className="small muted" style={{ maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {log.detalle ?? '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <div className="table-footer">
          <span>{logs.length} registros</span>
        </div>
      </div>
    </div>
  )
}
