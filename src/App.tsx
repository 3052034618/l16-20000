import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import { useAuthStore } from '@/stores/useAuthStore';
import type { UserRole } from '@/types';
import LoginPage from '@/pages/LoginPage';
import Dashboard3D from '@/pages/Dashboard3D';
import ApprovalCenter from '@/pages/ApprovalCenter';
import WorkOrderCenter from '@/pages/WorkOrderCenter';
import ContractCenter from '@/pages/ContractCenter';
import MonitorCenter from '@/pages/MonitorCenter';
import ReportCenter from '@/pages/ReportCenter';

const rolePermissions: Record<string, UserRole[]> = {
  '/': ['advertiser', 'operator', 'regulator'],
  '/approval': ['operator', 'regulator'],
  '/workorders': ['operator'],
  '/contracts': ['advertiser', 'operator', 'regulator'],
  '/monitor': ['regulator'],
  '/reports': ['advertiser', 'operator', 'regulator'],
};

function ProtectedRoute({ children, path }: { children: React.ReactNode; path: string }) {
  const { isAuthenticated, currentUser } = useAuthStore();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login', { replace: true });
      return;
    }
    const allowed = rolePermissions[path] || [];
    if (currentUser && !allowed.includes(currentUser.role)) {
      navigate('/', { replace: true });
    }
  }, [isAuthenticated, currentUser, path, navigate]);

  if (!isAuthenticated) return null;
  if (currentUser) {
    const allowed = rolePermissions[path] || [];
    if (!allowed.includes(currentUser.role)) return null;
  }
  return <>{children}</>;
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuthStore();
  const navigate = useNavigate();

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  if (isAuthenticated) return null;
  return <>{children}</>;
}

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
        <Route path="/" element={<ProtectedRoute path="/"><Dashboard3D /></ProtectedRoute>} />
        <Route path="/approval" element={<ProtectedRoute path="/approval"><ApprovalCenter /></ProtectedRoute>} />
        <Route path="/workorders" element={<ProtectedRoute path="/workorders"><WorkOrderCenter /></ProtectedRoute>} />
        <Route path="/contracts" element={<ProtectedRoute path="/contracts"><ContractCenter /></ProtectedRoute>} />
        <Route path="/monitor" element={<ProtectedRoute path="/monitor"><MonitorCenter /></ProtectedRoute>} />
        <Route path="/reports" element={<ProtectedRoute path="/reports"><ReportCenter /></ProtectedRoute>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}
