import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../../components/layout/Layout';
import { usersApi } from '../../services/api';

export default function UsersList() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => { usersApi.getAll().then(r => setUsers(r.data)).finally(() => setLoading(false)); }, []);
  return (
    <Layout>
      <div className="page-header">
        <h1>Usuarios</h1>
        <Link to="/users/new" className="btn btn-primary">+ Nuevo usuario</Link>
      </div>
      <div className="card">
        {loading ? <p>Cargando...</p> : (
          <div className="table-wrapper"><table>
            <thead><tr><th>Nombre</th><th>Email</th><th>Rol</th><th>Estado</th><th></th></tr></thead>
            <tbody>
              {users.map(u => (
                <tr key={u.id}>
                  <td>{u.name}</td><td>{u.email}</td>
                  <td><span style={{ background:'#e0e7ff', color:'#3730a3', padding:'2px 10px', borderRadius:99, fontSize:12 }}>{u.role_label}</span></td>
                  <td>{u.active ? <span style={{ color:'#16a34a' }}>Activo</span> : <span style={{ color:'#dc2626' }}>Inactivo</span>}</td>
                  <td><Link to={"/users/"+u.id+"/edit"} className="btn btn-sm btn-outline">Editar</Link></td>
                </tr>
              ))}
            </tbody>
          </table></div>
        )}
      </div>
    </Layout>
  );
}
