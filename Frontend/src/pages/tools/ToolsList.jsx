// Sección 5.2: Catálogo de herramientas con disponibilidad en tiempo real
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../../components/layout/Layout';
import { toolsApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function ToolsList() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [tools, setTools] = useState([]);
  const [loading, setLoading] = useState(true);
  const canManage = ['admin','supervisor'].includes(user?.role);

  function load() {
    setLoading(true);
    toolsApi.getAll().then(r => setTools(r.data)).finally(() => setLoading(false));
  }
  useEffect(load, []);

  async function handleDelete(id, name) {
    if (!window.confirm(`Deshabilitar "${name}"?`)) return;
    try {
      await toolsApi.remove(id);
      addToast('Herramienta deshabilitada');
      load();
    } catch (err) { addToast(err.response?.data?.error || 'Error', 'error'); }
  }

  return (
    <Layout>
      <div className="page-header">
        <h1>Herramientas</h1>
        {canManage && <Link to="/tools/new" className="btn btn-primary">+ Agregar</Link>}
      </div>
      <div className="card">
        {loading ? <p>Cargando...</p> : (
          <div className="table-wrapper"><table>
            <thead><tr><th>Codigo</th><th>Nombre</th><th>Categoria</th><th>Disponibles</th><th>Total</th><th>Estado</th>{canManage && <th></th>}</tr></thead>
            <tbody>
              {tools.map(t => (
                <tr key={t.id}>
                  <td>{t.code}</td>
                  <td>{t.name}</td>
                  <td>{t.category || '-'}</td>
                  <td style={{ fontWeight:600, color: t.quantity_available === 0 ? '#dc2626' : '#16a34a' }}>{t.quantity_available}</td>
                  <td>{t.quantity_total}</td>
                  <td><span className={"badge badge-"+t.condition_status}>{t.condition_status}</span></td>
                  {canManage && (
                    <td style={{ display:'flex', gap:6 }}>
                      <Link to={"/tools/"+t.id+"/edit"} className="btn btn-sm btn-outline">Editar</Link>
                      <button className="btn btn-sm btn-danger" onClick={() => handleDelete(t.id, t.name)}>Deshabilitar</button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table></div>
        )}
      </div>
    </Layout>
  );
}
