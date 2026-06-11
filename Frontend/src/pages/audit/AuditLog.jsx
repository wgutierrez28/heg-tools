// Sección 5.2: Trazabilidad — log de auditoría para admin y supervisor
import { useEffect, useState } from 'react';
import Layout from '../../components/layout/Layout';
import { auditApi } from '../../services/api';

export default function AuditLog() {
  const [entries, setEntries] = useState([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(true);
  const LIMIT = 20;

  useEffect(() => {
    setLoading(true);
    auditApi.getLog({ limit: LIMIT, offset }).then(r => { setEntries(r.data.data); setTotal(r.data.total); }).finally(() => setLoading(false));
  }, [offset]);

  return (
    <Layout>
      <div className="page-header"><h1>Log de auditoria</h1><span className="text-muted">{total} registros</span></div>
      <div className="card">
        {loading ? <p>Cargando...</p> : (
          <>
            <div className="table-wrapper"><table>
              <thead><tr><th>Fecha</th><th>Usuario</th><th>Accion</th><th>Entidad</th><th>ID</th><th>Detalle</th></tr></thead>
              <tbody>
                {entries.map(e => (
                  <tr key={e.id}>
                    <td style={{ fontSize:12, color:'#64748b' }}>{new Date(e.created_at).toLocaleString('es-CO')}</td>
                    <td>{e.user_name || 'Sistema'}</td>
                    <td><code style={{ fontSize:11, background:'#f1f5f9', padding:'2px 6px', borderRadius:4 }}>{e.action}</code></td>
                    <td>{e.entity}</td>
                    <td>{e.entity_id}</td>
                    <td style={{ fontSize:11, color:'#64748b', maxWidth:200, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                      {e.detail ? JSON.stringify(e.detail).substring(0,80) : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table></div>
            <div style={{ display:'flex', gap:8, marginTop:16, justifyContent:'flex-end' }}>
              <button className="btn btn-sm btn-outline" disabled={offset === 0} onClick={() => setOffset(o => Math.max(0, o - LIMIT))}>Anterior</button>
              <span className="text-muted" style={{ lineHeight:'30px' }}>{offset + 1}-{Math.min(offset + LIMIT, total)} de {total}</span>
              <button className="btn btn-sm btn-outline" disabled={offset + LIMIT >= total} onClick={() => setOffset(o => o + LIMIT)}>Siguiente</button>
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}
