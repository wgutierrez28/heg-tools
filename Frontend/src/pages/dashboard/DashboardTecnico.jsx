import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../../components/layout/Layout';
import { loansApi } from '../../services/api';

export default function DashboardTecnico() {
  const [stats, setStats] = useState(null);
  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([loansApi.dashboard(), loansApi.getAll({ status:'aprobado' })])
      .then(([s, l]) => { setStats(s.data); setLoans(l.data); })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Layout><p>Cargando...</p></Layout>;
  return (
    <Layout>
      <div className="page-header">
        <h1>Mis prestamos</h1>
        <Link to="/loans/new" className="btn btn-primary">+ Solicitar herramienta</Link>
      </div>
      <div className="stats-grid">
        <div className="stat-card"><div className="stat-value">{stats?.myActiveLoans ?? 0}</div><div className="stat-label">Prestamos activos</div></div>
        <div className="stat-card"><div className="stat-value">{stats?.myPendingLoans ?? 0}</div><div className="stat-label">En espera de aprobacion</div></div>
        <div className="stat-card"><div className="stat-value">{stats?.myTotalLoans ?? 0}</div><div className="stat-label">Total historico</div></div>
      </div>
      {loans.length > 0 && (
        <div className="card">
          <h2 style={{ fontSize:16, fontWeight:600, marginBottom:16 }}>Herramientas en mi poder</h2>
          <div className="table-wrapper"><table>
            <thead><tr><th>Herramienta</th><th>Codigo</th><th>Cant.</th><th>Devolver antes de</th><th></th></tr></thead>
            <tbody>
              {loans.map(l => (
                <tr key={l.id}>
                  <td>{l.tool_name}</td><td>{l.tool_code}</td><td>{l.quantity}</td>
                  <td>{l.expected_return ? new Date(l.expected_return).toLocaleDateString('es-CO') : '-'}</td>
                  <td><Link to={"/loans/"+l.id} className="btn btn-sm btn-outline">Devolver</Link></td>
                </tr>
              ))}
            </tbody>
          </table></div>
        </div>
      )}
    </Layout>
  );
}
