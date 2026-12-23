import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/Button';

export function UnauthorizedPage() {
  const { user } = useAuth();
  const home = user?.role === 'admin' ? '/admin' : user?.role === 'user' ? '/student' : '/login';

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 ring-1 ring-rose-200">
        <ShieldAlert className="h-8 w-8" aria-hidden="true" />
      </div>
      <h1 className="mt-5 font-display text-3xl font-extrabold text-slate-900">Access Denied</h1>
      <p className="mt-2 max-w-md text-sm text-slate-500">
        You do not have permission to view this page with your current role ({user?.role ?? 'guest'}).
      </p>
      <Link to={home} className="mt-6">
        <Button>Return to Dashboard</Button>
      </Link>
    </div>
  );
}
