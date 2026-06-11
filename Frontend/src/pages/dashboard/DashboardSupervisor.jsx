import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../../components/layout/Layout';
import { loansApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';

export default function DashboardSupervisor() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const { addToast } = useToast();

  const load = useCallback(() => {
    setLoading(true);
    loansApi.dashboard().then(r => setStats(r.data)).finally(() => setLoading(false));
  }, []);
  useEffect(load, [load]);

  async function handleDecision(id, status) {
    try {
      await loansApi.updateStatus(id, { status });
      addToast(status === 'aprobado' ? 'Prestamo aprobado' : 'Prestamo rechazado', status === 'aprobado' ? 'success' : 'warning');
      load();
    } catch (err) { addToast(err.response?.data?.error || 'Error', 'error'); }
  }

  if (loading) return <Layout><p>Cargando...</p></Layout>;
  return (
    <Layout>
      <div className="page-header"><h1>Panel Supervisor</h1></div>
      <div className="stats-grid">
        <div className="stat-card"><div className="stat-value">{stats?.pendingLoans ?? 0}</div><div className="stat-label">Pendientes de aprobacion</div></div>
        <div className="stat-card"><div className="stat-value">{stats?.activeLoans ?? 0}</div><div className="stat-label">Prestamos activos</div></div>
      </div>
      <div className="card">
        <h2 style={{ fontSize:16, fontWeight:600, marginBottom:16 }}>Solicitudes por aprobar</h2>
        {!stats?.pendingList?.length
          ? <p className="text-muted">No hay solicitudes pendientes.</p>
          : <div className="table-wrapper"><table>
              <thead><tr><th>Herramienta</th><th>Tecnico</th><th>Cant.</th><th>Fecha</th><th>Acciones</th></tr></thead>
              <tbody>
                {stats.pendingList.map(l => (
                  <tr key={l.id}>
                    <td>{l.tool_name}</td><td>{l.requester_name}</td><td>{l.quantity}</td>
                    <td>{new Date(l.request_date).toLocaleDateString('es-CO')}</td>
                    <td style={{ display:'flex', gap:6 }}>
                      <button className="btn btn-sm btn-success" onClick={() => handleDecision(l.id,'aprobado')}>Aprobar</button>
                      <button className="btn btn-sm btn-danger" onClick={() => handleDecision(l.id,'rechazado')}>Rechazar</button>
                      <Link to={"/loans/"+l.id} className="btn btn-sm btn-outline">Ver</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table></div>
        }
      </div>
    </Layout>
  );
}
