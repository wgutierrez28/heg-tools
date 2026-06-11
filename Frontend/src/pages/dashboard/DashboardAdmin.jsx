import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../../components/layout/Layout';
import { loansApi } from '../../services/api';

export default function DashboardAdmin() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => { loansApi.dashboard().then(r => setStats(r.data)).finally(() => setLoading(false)); }, []);
  if (loading) return <Layout><p>Cargando...</p></Layout>;
  return (
    <Layout>
      <div className="page-header">
        <h1>Panel Administrador</h1>
        <Link to="/tools/new" className="btn btn-primary">+ Nueva herramienta</Link>
      </div>
      <div className="stats-grid">
        <div className="stat-card"><div className="stat-value">{stats?.pendingLoans ?? 0}</div><div className="stat-label">Solicitudes pendientes</div></div>
        <div className="stat-card"><div className="stat-value">{stats?.activeLoans ?? 0}</div><div className="stat-label">Prestamos activos</div></div>
        <div className="stat-card"><div className="stat-value">{stats?.totalTools ?? 0}</div><div className="stat-label">Herramientas en catalogo</div></div>
        <div className="stat-card"><div className="stat-value" style={{ color: stats?.outOfStock > 0 ? '#dc2626':'#16a34a' }}>{stats?.outOfStock ?? 0}</div><div className="stat-label">Sin stock</div></div>
      </div>
      {stats?.pendingList?.length > 0 && (
        <div className="card">
          <h2 style={{ fontSize:16, fontWeight:600, marginBottom:16 }}>Solicitudes pendientes</h2>
          <div className="table-wrapper"><table>
            <thead><tr><th>Herramienta</th><th>Solicitante</th><th>Cant.</th><th>Fecha</th><th></th></tr></thead>
            <tbody>
              {stats.pendingList.map(l => (
                <tr key={l.id}>
                  <td>{l.tool_name}</td><td>{l.requester_name}</td><td>{l.quantity}</td>
                  <td>{new Date(l.request_date).toLocaleDateString('es-CO')}</td>
                  <td><Link to={"/loans/"+l.id} className="btn btn-sm btn-primary">Ver</Link></td>
                </tr>
              ))}
            </tbody>
          </table></div>
        </div>
      )}
    </Layout>
  );
}
