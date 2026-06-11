import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';

import Login from './pages/auth/Login';
import DashboardAdmin from './pages/dashboard/DashboardAdmin';
import DashboardSupervisor from './pages/dashboard/DashboardSupervisor';
import DashboardTecnico from './pages/dashboard/DashboardTecnico';
import ToolsList from './pages/tools/ToolsList';
import ToolForm from './pages/tools/ToolForm';
import LoansList from './pages/loans/LoansList';
import NewLoan from './pages/loans/NewLoan';
import LoanDetail from './pages/loans/LoanDetail';
import LoanHistory from './pages/loans/LoanHistory';
import UsersList from './pages/users/UsersList';
import UserForm from './pages/users/UserForm';
import AuditLog from './pages/audit/AuditLog';

function PrivateRoute({ children }) {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" />;
}

function RoleRoute({ children, roles }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" />;
  if (!roles.includes(user.role)) return <Navigate to="/unauthorized" />;
  return children;
}

function AppRoutes() {
  const { user } = useAuth();

  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route path="/dashboard" element={
        <PrivateRoute>
          {user?.role === 'admin' && <DashboardAdmin />}
          {user?.role === 'supervisor' && <DashboardSupervisor />}
          {user?.role === 'tecnico' && <DashboardTecnico />}
        </PrivateRoute>
      } />

      <Route path="/tools" element={<PrivateRoute><ToolsList /></PrivateRoute>} />
      <Route path="/tools/new" element={<RoleRoute roles={['admin']}><ToolForm /></RoleRoute>} />
      <Route path="/tools/:id/edit" element={<RoleRoute roles={['admin']}><ToolForm /></RoleRoute>} />

      <Route path="/loans" element={<PrivateRoute><LoansList /></PrivateRoute>} />
      <Route path="/loans/new" element={<RoleRoute roles={['tecnico']}><NewLoan /></RoleRoute>} />
      <Route path="/loans/:id" element={<PrivateRoute><LoanDetail /></PrivateRoute>} />
      <Route path="/loans/history" element={<PrivateRoute><LoanHistory /></PrivateRoute>} />

      <Route path="/users" element={<RoleRoute roles={['admin']}><UsersList /></RoleRoute>} />
      <Route path="/users/new" element={<RoleRoute roles={['admin']}><UserForm /></RoleRoute>} />
      <Route path="/users/:id/edit" element={<RoleRoute roles={['admin']}><UserForm /></RoleRoute>} />

      <Route path="/audit" element={<RoleRoute roles={['admin','supervisor']}><AuditLog /></RoleRoute>} />

      <Route path="/unauthorized" element={<div style={{padding:'2rem'}}>No tienes permiso para ver esta página.</div>} />
      <Route path="*" element={<Navigate to={user ? '/dashboard' : '/login'} />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <AppRoutes />
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}