import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../../components/layout/Layout';
import { loansApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export default function LoansList() {
  const { user } = useAuth();
  const [loans, setLoans] = useState([]);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    loansApi.getAll(status ? { status } : {}).then(r => setLoans(r.data)).finally(() => setLoading(false));
  }, [status]);

  return (
    <Layout>
      <div className="page-header">
        <h1>Prestamos</h1>
        {user?.role === 'tecnico' && <Link to="/loans/new" className="btn btn-primary">+ Solicitar</Link>}
      </div>
      <div style={{ marginBottom:16 }}>
        {['','pendiente','aprobado','rechazado','devuelto'].map(s => (
          <button key={s} className={"btn btn-sm " + (status === s ? 'btn-primary' : 'btn-outline')}
            style={{ marginRight:6 }} onClick={() => setStatus(s)}>
            {s || 'Todos'}
          </button>
        ))}
      </div>
      <div className="card">
        {loading ? <p>Cargando...</p> : (
          <div className="table-wrapper"><table>
            <thead><tr><th>ID</th><th>Herramienta</th><th>Solicitante</th><th>Cant.</th><th>Estado</th><th>Fecha</th><th></th></tr></thead>
            <tbody>
              {loans.map(l => (
                <tr key={l.id}>
                  <td>#{l.id}</td>
                  <td>{l.tool_name}</td>
                  <td>{l.requester_name}</td>
                  <td>{l.quantity}</td>
                  <td><span className={"badge badge-"+l.status}>{l.status}</span></td>
                  <td>{new Date(l.request_date).toLocaleDateString('es-CO')}</td>
                  <td><Link to={"/loans/"+l.id} className="btn btn-sm btn-outline">Ver</Link></td>
                </tr>
              ))}
            </tbody>
          </table></div>
        )}
      </div>
    </Layout>
  );
}
