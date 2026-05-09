import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth';
import { Layout } from '@/components/Layout';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { LoginPage } from '@/pages/LoginPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { ClientsPage } from '@/pages/ClientsPage';
import { LoansPage } from '@/pages/LoansPage';
import { InstallmentsPage } from '@/pages/InstallmentsPage';
import { ReportsPage } from '@/pages/ReportsPage';
import { InviteRegisterPage } from '@/pages/InviteRegisterPage';
import { AdminInvitesPage } from '@/pages/AdminInvitesPage';
import { LoanRequestPage } from '@/pages/LoanRequestPage';
import { AdminLoanRequestsPage } from '@/pages/AdminLoanRequestsPage';
import { LoanDetailPage } from '@/pages/LoanDetailPage';
import { PromissoryNotePage } from '@/pages/PromissoryNotePage';
import { PromissoryNotesListPage } from '@/pages/PromissoryNotesListPage';

function App() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  return (
    <BrowserRouter>
      <Routes>
        {/* Rotas públicas */}
        <Route
          path="/login"
          element={isAuthenticated ? <Navigate to="/" replace /> : <LoginPage />}
        />
        <Route path="/convite/:token" element={<InviteRegisterPage />} />

        {/* Rotas protegidas */}
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }
        >
          <Route index element={<DashboardPage />} />

          {/* Admin only */}
          <Route
            path="clientes"
            element={
              <ProtectedRoute requiredRole="admin">
                <ClientsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="relatorios"
            element={
              <ProtectedRoute requiredRole="admin">
                <ReportsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="admin/solicitacoes"
            element={
              <ProtectedRoute requiredRole="admin">
                <AdminLoanRequestsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="admin/convites"
            element={
              <ProtectedRoute requiredRole="admin">
                <AdminInvitesPage />
              </ProtectedRoute>
            }
          />

          {/* Client only */}
          <Route
            path="solicitacao"
            element={
              <ProtectedRoute requiredRole="client">
                <LoanRequestPage />
              </ProtectedRoute>
            }
          />

          {/* Admin + Client */}
          <Route path="emprestimos" element={<LoansPage />} />
          <Route path="emprestimos/:id" element={<LoanDetailPage />} />
          <Route path="parcelas" element={<InstallmentsPage />} />
          <Route path="notas-promissorias" element={<PromissoryNotesListPage />} />
          <Route path="notas-promissorias/:id" element={<PromissoryNotePage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
