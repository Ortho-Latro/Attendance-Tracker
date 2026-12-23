import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { AppShell } from './components/layout/AppShell';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { PageLoader } from './components/ui/Spinner';
import { LoginPage } from './pages/LoginPage';
import { UnauthorizedPage } from './pages/UnauthorizedPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { CheckInPage } from './pages/admin/CheckInPage';
import { StudentsPage } from './pages/admin/StudentsPage';
import { StudentDetailPage } from './pages/admin/StudentDetailPage';
import { AttendancePage } from './pages/admin/AttendancePage';
import { SchedulesPage } from './pages/admin/SchedulesPage';
import { StudentDashboardPage } from './pages/student/StudentDashboardPage';
import { MyAttendancePage } from './pages/student/MyAttendancePage';
import { StudentSchedulesPage } from './pages/student/StudentSchedulesPage';

function RootRedirect() {
  const { isAuthenticated, isReady, user } = useAuth();
  if (!isReady) return <PageLoader message="Loading..." />;
  if (!isAuthenticated || !user) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === 'admin' ? '/admin' : '/student'} replace />;
}

export function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<RootRedirect />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/unauthorized" element={<UnauthorizedPage />} />

            {/* Admin Portal */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AppShell>
                    <AdminDashboardPage />
                  </AppShell>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/check-in"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AppShell>
                    <CheckInPage />
                  </AppShell>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/students"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AppShell>
                    <StudentsPage />
                  </AppShell>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/students/:studentId"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AppShell>
                    <StudentDetailPage />
                  </AppShell>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/attendance"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AppShell>
                    <AttendancePage />
                  </AppShell>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/schedules"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AppShell>
                    <SchedulesPage />
                  </AppShell>
                </ProtectedRoute>
              }
            />

            {/* Student Portal */}
            <Route
              path="/student"
              element={
                <ProtectedRoute allowedRoles={['user']}>
                  <AppShell>
                    <StudentDashboardPage />
                  </AppShell>
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/attendance"
              element={
                <ProtectedRoute allowedRoles={['user']}>
                  <AppShell>
                    <MyAttendancePage />
                  </AppShell>
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/schedules"
              element={
                <ProtectedRoute allowedRoles={['user']}>
                  <AppShell>
                    <StudentSchedulesPage />
                  </AppShell>
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
