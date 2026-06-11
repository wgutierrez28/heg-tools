import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Layout from '../../components/layout/Layout';
import { toolsApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';

const EMPTY = { code:'', name:'', description:'', category:'', quantity_total:1, condition_status:'buena' };

export default function ToolForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [form, setForm] = useState(EMPTY);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isEdit) toolsApi.getOne(id).then(r => setForm(r.data));
  }, [id, isEdit]);

  function set(k, v) { setForm(f => ({ ...f, [k]: v })); }

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      if (isEdit) await toolsApi.update(id, form);
      else        await toolsApi.create(form);
      addToast(isEdit ? 'Herramienta actualizada' : 'Herramienta creada');
      navigate('/tools');
    } catch (err) { addToast(err.response?.data?.error || 'Error', 'error'); }
    finally { setLoading(false); }
  }

  return (
    <Layout>
      <div className="page-header"><h1>{isEdit ? 'Editar' : 'Nueva'} herramienta</h1></div>
      <div className="card" style={{ maxWidth:520 }}>
        <form onSubmit={handleSubmit}>
          <div className="form-group"><label>Codigo *</label><input required value={form.code} onChange={e => set('code', e.target.value)} disabled={isEdit} /></div>
          <div className="form-group"><label>Nombre *</label><input required value={form.name} onChange={e => set('name', e.target.value)} /></div>
          <div className="form-group"><label>Categoria</label><input value={form.category} onChange={e => set('category', e.target.value)} /></div>
          <div className="form-group"><label>Descripcion</label><textarea rows={3} value={form.description} onChange={e => set('description', e.target.value)} /></div>
          {!isEdit && <div className="form-group"><label>Cantidad total *</label><input type="number" min={1} required value={form.quantity_total} onChange={e => set('quantity_total', parseInt(e.target.value))} /></div>}
          <div className="form-group"><label>Estado</label>
            <select value={form.condition_status} onChange={e => set('condition_status', e.target.value)}>
              <option value="buena">Buena</option>
              <option value="regular">Regular</option>
              <option value="mala">Mala</option>
            </select>
          </div>
          <div style={{ display:'flex', gap:8 }}>
            <button className="btn btn-primary" disabled={loading}>{loading ? 'Guardando...' : 'Guardar'}</button>
            <button type="button" className="btn btn-outline" onClick={() => navigate('/tools')}>Cancelar</button>
          </div>
        </form>
      </div>
    </Layout>
  );
}
