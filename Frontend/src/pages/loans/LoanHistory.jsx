// Sección 5.2: Historial completo de prestamos para admin y supervisor
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../../components/layout/Layout';
import { loansApi } from '../../services/api';

export default function LoanHistory() {
  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loansApi.getAll().then(r => setLoans(r.data)).finally(() => setLoading(false));
  }, []);

  return (
    <Layout>
      <div className="page-header"><h1>Historial de prestamos</h1></div>
      <div className="card">
        {loading ? <p>Cargando...</p> : (
          <div className="table-wrapper"><table>
            <thead><tr><th>ID</th><th>Herramienta</th><th>Tecnico</th><th>Cant.</th><th>Estado</th><th>Solicitado</th><th>Devuelto</th><th></th></tr></thead>
            <tbody>
              {loans.map(l => (
                <tr key={l.id}>
                  <td>#{l.id}</td>
                  <td>{l.tool_name}</td>
                  <td>{l.requester_name}</td>
                  <td>{l.quantity}</td>
                  <td><span className={"badge badge-"+l.status}>{l.status}</span></td>
                  <td>{new Date(l.request_date).toLocaleDateString('es-CO')}</td>
                  <td>{l.actual_return_date ? new Date(l.actual_return_date).toLocaleDateString('es-CO') : '-'}</td>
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
