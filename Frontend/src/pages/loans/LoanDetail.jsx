// Vista detallada de un prestamo — permite aprobar, rechazar o registrar devolucion
import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Layout from '../../components/layout/Layout';
import { loansApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function LoanDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addToast } = useToast();
  const [loan, setLoan] = useState(null);
  const [returnCondition, setReturnCondition] = useState('buena');
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(false);

  function load() {
    loansApi.getOne(id).then(r => setLoan(r.data)).finally(() => setLoading(false));
  }
  useEffect(load, [id]);

  async function handleStatus(status) {
    setActing(true);
    try {
      await loansApi.updateStatus(id, { status });
      addToast(status === 'aprobado' ? 'Prestamo aprobado, inventario actualizado' : 'Prestamo rechazado', status === 'aprobado' ? 'success' : 'warning');
      load();
    } catch (err) { addToast(err.response?.data?.error || 'Error', 'error'); }
    finally { setActing(false); }
  }

  async function handleReturn() {
    setActing(true);
    try {
      await loansApi.returnLoan(id, { return_condition: returnCondition });
      addToast('Devolucion registrada, herramienta liberada en inventario');
      navigate('/loans');
    } catch (err) { addToast(err.response?.data?.error || 'Error', 'error'); }
    finally { setActing(false); }
  }

  if (loading) return <Layout><p>Cargando...</p></Layout>;
  if (!loan)   return <Layout><p>Prestamo no encontrado</p></Layout>;

  const canApprove = ['admin','supervisor'].includes(user?.role) && loan.status === 'pendiente';
  const canReturn  = loan.status === 'aprobado' && (user?.role !== 'tecnico' || loan.requested_by === user?.id);

  return (
    <Layout>
      <div className="page-header">
        <h1>Prestamo #{loan.id}</h1>
        <span className={"badge badge-"+loan.status} style={{ fontSize:14, padding:'4px 14px' }}>{loan.status}</span>
      </div>
      <div className="card" style={{ maxWidth:560 }}>
        <table style={{ fontSize:14 }}>
          <tbody>
            <tr><td style={{ color:'#64748b', paddingRight:16, paddingBottom:10 }}>Herramienta</td><td><strong>{loan.tool_name}</strong> ({loan.tool_code})</td></tr>
            <tr><td style={{ color:'#64748b', paddingRight:16, paddingBottom:10 }}>Solicitante</td><td>{loan.requester_name}</td></tr>
            <tr><td style={{ color:'#64748b', paddingRight:16, paddingBottom:10 }}>Cantidad</td><td>{loan.quantity}</td></tr>
            <tr><td style={{ color:'#64748b', paddingRight:16, paddingBottom:10 }}>Solicitud</td><td>{new Date(loan.request_date).toLocaleString('es-CO')}</td></tr>
            {loan.approval_date && <tr><td style={{ color:'#64748b', paddingRight:16, paddingBottom:10 }}>Aprobacion</td><td>{new Date(loan.approval_date).toLocaleString('es-CO')} — {loan.approver_name}</td></tr>}
            {loan.expected_return && <tr><td style={{ color:'#64748b', paddingRight:16, paddingBottom:10 }}>Devolucion esperada</td><td>{new Date(loan.expected_return).toLocaleDateString('es-CO')}</td></tr>}
            {loan.actual_return_date && <tr><td style={{ color:'#64748b', paddingRight:16, paddingBottom:10 }}>Devuelto el</td><td>{new Date(loan.actual_return_date).toLocaleString('es-CO')}</td></tr>}
            {loan.return_condition && <tr><td style={{ color:'#64748b', paddingRight:16, paddingBottom:10 }}>Estado devolucion</td><td><span className={"badge badge-"+loan.return_condition}>{loan.return_condition}</span></td></tr>}
            {loan.notes && <tr><td style={{ color:'#64748b', paddingRight:16, paddingBottom:10 }}>Observaciones</td><td>{loan.notes}</td></tr>}
          </tbody>
        </table>

        {canApprove && (
          <div style={{ marginTop:20, paddingTop:20, borderTop:'1px solid #e2e8f0', display:'flex', gap:8 }}>
            <button className="btn btn-success" disabled={acting} onClick={() => handleStatus('aprobado')}>Aprobar prestamo</button>
            <button className="btn btn-danger"  disabled={acting} onClick={() => handleStatus('rechazado')}>Rechazar</button>
          </div>
        )}

        {canReturn && (
          <div style={{ marginTop:20, paddingTop:20, borderTop:'1px solid #e2e8f0' }}>
            <div className="form-group">
              <label>Estado de la herramienta al devolver</label>
              <select value={returnCondition} onChange={e => setReturnCondition(e.target.value)}>
                <option value="buena">Buena</option>
                <option value="regular">Regular</option>
                <option value="mala">Mala</option>
              </select>
            </div>
            <button className="btn btn-primary" disabled={acting} onClick={handleReturn}>Registrar devolucion</button>
          </div>
        )}
      </div>
    </Layout>
  );
}
