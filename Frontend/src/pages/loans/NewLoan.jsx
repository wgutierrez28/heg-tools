// Sección 5.3: El tecnico solicita; queda en 'pendiente' hasta aprobacion del supervisor
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../components/layout/Layout';
import { toolsApi, loansApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';

export default function NewLoan() {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [tools, setTools] = useState([]);
  const [form, setForm] = useState({ tool_id:'', quantity:1, expected_return:'', notes:'' });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    toolsApi.getAll({ available:'true' }).then(r => setTools(r.data));
  }, []);

  function set(k, v) { setForm(f => ({ ...f, [k]: v })); }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.tool_id) return addToast('Selecciona una herramienta', 'warning');
    setLoading(true);
    try {
      await loansApi.request(form);
      addToast('Solicitud enviada, pendiente de aprobacion del supervisor');
      navigate('/loans');
    } catch (err) { addToast(err.response?.data?.error || 'Error', 'error'); }
    finally { setLoading(false); }
  }

  const selected = tools.find(t => t.id === parseInt(form.tool_id));

  return (
    <Layout>
      <div className="page-header"><h1>Solicitar herramienta</h1></div>
      <div className="card" style={{ maxWidth:520 }}>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Herramienta *</label>
            <select required value={form.tool_id} onChange={e => set('tool_id', e.target.value)}>
              <option value="">-- Seleccionar --</option>
              {tools.map(t => (
                <option key={t.id} value={t.id}>{t.name} ({t.code}) — {t.quantity_available} disponibles</option>
              ))}
            </select>
          </div>
          {selected && (
            <div className="card" style={{ background:'#f8fafc', marginBottom:16, padding:12 }}>
              <p style={{ fontSize:13 }}><strong>Estado:</strong> <span className={"badge badge-"+selected.condition_status}>{selected.condition_status}</span></p>
              {selected.description && <p style={{ fontSize:13, marginTop:4 }}>{selected.description}</p>}
            </div>
          )}
          <div className="form-group">
            <label>Cantidad *</label>
            <input type="number" min={1} max={selected?.quantity_available || 1} required value={form.quantity} onChange={e => set('quantity', parseInt(e.target.value))} />
          </div>
          <div className="form-group">
            <label>Fecha de devolucion estimada</label>
            <input type="date" value={form.expected_return} onChange={e => set('expected_return', e.target.value)} min={new Date().toISOString().split('T')[0]} />
          </div>
          <div className="form-group">
            <label>Observaciones</label>
            <textarea rows={3} value={form.notes} onChange={e => set('notes', e.target.value)} placeholder="Detalla el trabajo para el que necesitas la herramienta..." />
          </div>
          <div style={{ display:'flex', gap:8 }}>
            <button className="btn btn-primary" disabled={loading}>{loading ? 'Enviando...' : 'Enviar solicitud'}</button>
            <button type="button" className="btn btn-outline" onClick={() => navigate('/loans')}>Cancelar</button>
          </div>
        </form>
      </div>
    </Layout>
  );
}
