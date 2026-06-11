import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const NAV_ITEMS = [
  ['Dashboard',    '/',              ['admin','supervisor','tecnico']],
  ['Herramientas', '/tools',         ['admin','supervisor','tecnico']],
  ['Préstamos',    '/loans',         ['admin','supervisor','tecnico']],
  ['Solicitar',    '/loans/new',     ['tecnico']],
  ['Historial',    '/loans/history', ['admin','supervisor']],
  ['Usuarios',     '/users',         ['admin']],
  ['Auditoría',    '/audit',         ['admin','supervisor']],
];

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  function handleLogout() { logout(); navigate('/login'); }
  const items = NAV_ITEMS.filter(([,,roles]) => roles.includes(user?.role));
  return (
    <nav style={{ width:220, background:'#1e3a8a', color:'#fff', display:'flex', flexDirection:'column', padding:'24px 0', flexShrink:0 }}>
      <div style={{ padding:'0 20px 24px', borderBottom:'1px solid rgba(255,255,255,.15)' }}>
        <div style={{ fontWeight:700, fontSize:17 }}>HEG Tools</div>
        <div style={{ fontSize:12, opacity:.7, marginTop:4 }}>
          {user?.name}<br/>
          <span style={{ background:'rgba(255,255,255,.2)', padding:'1px 8px', borderRadius:99, fontSize:11 }}>{user?.roleLabel}</span>
        </div>
      </div>
      <div style={{ flex:1, padding:'12px 0' }}>
        {items.map(([label, path]) => (
          <NavLink key={path} to={path} end={path==='/'}
            style={({ isActive }) => ({ display:'block', padding:'10px 20px', color: isActive ? '#fff':'rgba(255,255,255,.7)', background: isActive ? 'rgba(255,255,255,.15)':'transparent', fontSize:14, borderLeft: isActive ? '3px solid #60a5fa':'3px solid transparent', transition:'all .15s' })}>
            {label}
          </NavLink>
        ))}
      </div>
      <button onClick={handleLogout} style={{ margin:'0 16px', padding:'10px 16px', background:'rgba(255,255,255,.1)', color:'#fff', border:'none', borderRadius:8, cursor:'pointer', fontSize:14 }}>
        Cerrar sesión
      </button>
    </nav>
  );
}
