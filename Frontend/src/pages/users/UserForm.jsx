import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Layout from '../../components/layout/Layout';
import { usersApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';

const EMPTY = { name:'', email:'', password:'', role_id:3, active:true };

export default function UserForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [form, setForm] = useState(EMPTY);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isEdit) usersApi.getOne(id).then(r => setForm({ ...r.data, password:'' }));
  }, [id, isEdit]);

  function set(k, v) { setForm(f => ({ ...f, [k]: v })); }

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      const data = { ...form };
      if (isEdit && !data.password) delete data.password;
      if (isEdit) await usersApi.update(id, data);
      else        await usersApi.create(data);
      addToast(isEdit ? 'Usuario actualizado' : 'Usuario creado');
      navigate('/users');
    } catch (err) { addToast(err.response?.data?.error || 'Error', 'error'); }
    finally { setLoading(false); }
  }

  return (
    <Layout>
      <div className="page-header"><h1>{isEdit ? 'Editar' : 'Nuevo'} usuario</h1></div>
      <div className="card" style={{ maxWidth:480 }}>
        <form onSubmit={handleSubmit}>
          <div className="form-group"><label>Nombre *</label><input required value={form.name} onChange={e => set('name', e.target.value)} /></div>
          <div className="form-group"><label>Email *</label><input type="email" required value={form.email} onChange={e => set('email', e.target.value)} /></div>
          <div className="form-group"><label>{isEdit ? 'Nueva contrasena (dejar en blanco para no cambiar)' : 'Contrasena *'}</label><input type="password" required={!isEdit} value={form.password} onChange={e => set('password', e.target.value)} /></div>
          <div className="form-group"><label>Rol *</label>
            <select value={form.role_id} onChange={e => set('role_id', parseInt(e.target.value))}>
              <option value={1}>Administrador</option>
              <option value={2}>Supervisor</option>
              <option value={3}>Tecnico</option>
            </select>
          </div>
          {isEdit && (
            <div className="form-group"><label>Estado</label>
              <select value={form.active ? '1' : '0'} onChange={e => set('active', e.target.value === '1')}>
                <option value="1">Activo</option>
                <option value="0">Inactivo</option>
              </select>
            </div>
          )}
          <div style={{ display:'flex', gap:8 }}>
            <button className="btn btn-primary" disabled={loading}>{loading ? 'Guardando...' : 'Guardar'}</button>
            <button type="button" className="btn btn-outline" onClick={() => navigate('/users')}>Cancelar</button>
          </div>
        </form>
      </div>
    </Layout>
  );
}
