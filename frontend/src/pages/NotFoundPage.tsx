import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/Button';

export function NotFoundPage() {
  const { user } = useAuth();
  const home = user?.role === 'admin' ? '/admin' : user?.role === 'user' ? '/student' : '/login';

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 ring-1 ring-slate-200">
        <Compass className="h-8 w-8" aria-hidden="true" />
      </div>
      <p className="mt-5 text-xs font-bold uppercase tracking-widest text-brand-700">Error 404</p>
      <h1 className="mt-1 font-display text-3xl font-extrabold text-slate-900">Page not found</h1>
      <p className="mt-2 max-w-md text-sm text-slate-500">
        The page you are looking for does not exist or has been moved.
      </p>
      <Link to={home} className="mt-6">
        <Button>Go Home</Button>
      </Link>
    </div>
  );
}
