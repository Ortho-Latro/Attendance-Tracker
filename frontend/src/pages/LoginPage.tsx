import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  CalendarCheck2,
  Eye,
  EyeOff,
  GraduationCap,
  IdCard,
  Lock,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { ApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { ClockBadge } from '../components/layout/ClockBadge';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';

export function LoginPage() {
  const { login, isAuthenticated, user, sessionMessage, clearSessionMessage } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from;

  const [studentId, setStudentId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ studentId?: string; password?: string }>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isAuthenticated && user) {
      const target =
        from && ((user.role === 'admin' && from.startsWith('/admin')) || (user.role === 'user' && from.startsWith('/student')))
          ? from
          : user.role === 'admin'
            ? '/admin'
            : '/student';
      navigate(target, { replace: true });
    }
  }, [isAuthenticated, user, from, navigate]);

  const validate = () => {
    const next: typeof errors = {};
    if (!studentId.trim()) {
      next.studentId = 'Please enter your Student ID or Admin ID.';
    }
    if (!password) {
      next.password = 'Please enter your password.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setApiError(null);
    clearSessionMessage();
    if (!validate()) return;

    setSubmitting(true);
    try {
      const loggedIn = await login(studentId.trim(), password);
      const target =
        from &&
        ((loggedIn.role === 'admin' && from.startsWith('/admin')) ||
          (loggedIn.role === 'user' && from.startsWith('/student')))
          ? from
          : loggedIn.role === 'admin'
            ? '/admin'
            : '/student';
      navigate(target, { replace: true });
    } catch (err) {
      setApiError(
        err instanceof ApiError
          ? err.message
          : 'Unable to sign in. Please check your credentials.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-2">
      {/* Left Hero Panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-brand-950 via-brand-900 to-teal-800 p-10 text-white lg:flex xl:p-14">
        <div
          className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-teal-400/20 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-emerald-400/15 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25 backdrop-blur">
            <GraduationCap className="h-6 w-6 text-teal-200" aria-hidden="true" />
          </div>
          <div>
            <p className="font-display text-lg font-extrabold tracking-tight">Merha</p>
            <p className="text-xs text-teal-200/90">Attendance Tracker</p>
          </div>
        </div>

        <div className="relative z-10 max-w-md space-y-6">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-teal-100 ring-1 ring-white/20">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Built for Africa/Addis_Ababa (EAT)
          </span>
          <h1 className="font-display text-4xl font-extrabold leading-tight tracking-tight">
            Effortless, time-accurate attendance tracking.
          </h1>
          <p className="text-sm leading-relaxed text-teal-100/85">
            Manage students with Ethiopian-year IDs, configure regular and temporary class
            schedules, and run instant check-ins with automatic on-time and late detection.
          </p>

          <div className="grid grid-cols-1 gap-3 pt-2">
            {[
              {
                icon: <CalendarCheck2 className="h-4.5 w-4.5 text-teal-300" />,
                title: 'Smart Schedule Windows',
                desc: 'Temporary overrides automatically take priority over regular schedules.',
              },
              {
                icon: <ShieldCheck className="h-4.5 w-4.5 text-teal-300" />,
                title: 'Role-Based Access',
                desc: 'Dedicated portals for administrators and enrolled students.',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="flex items-start gap-3 rounded-2xl bg-white/8 p-4 ring-1 ring-white/12 backdrop-blur-sm"
              >
                <div className="mt-0.5 shrink-0">{item.icon}</div>
                <div>
                  <p className="text-sm font-bold text-white">{item.title}</p>
                  <p className="mt-0.5 text-xs text-teal-100/80">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="relative z-10 text-xs text-teal-200/70">
          Merha Attendance Tracker • Secure JWT Session
        </p>
      </div>

      {/* Right Form Panel */}
      <div className="flex flex-col justify-between bg-slate-50 px-6 py-8 sm:px-10 lg:px-14">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-700 text-white">
              <GraduationCap className="h-5 w-5" aria-hidden="true" />
            </div>
            <span className="font-display text-base font-extrabold text-slate-900">
              Merha Attendance
            </span>
          </div>
          <div className="ml-auto">
            <ClockBadge showDate={false} />
          </div>
        </div>

        <main className="mx-auto my-10 w-full max-w-md">
          <div className="rounded-3xl border border-slate-200/80 bg-white p-7 shadow-xl shadow-slate-200/60 sm:p-9">
            <div className="mb-7">
              <h2 className="font-display text-2xl font-extrabold tracking-tight text-slate-900">
                Welcome back
              </h2>
              <p className="mt-1.5 text-sm text-slate-500">
                Sign in with your Student ID (e.g.{' '}
                <span className="font-mono font-medium text-slate-700">መርሐ/0001/19</span>) or Admin
                ID.
              </p>
            </div>

            {sessionMessage && (
              <Alert
                variant="warning"
                title="Session Notice"
                description={sessionMessage}
                className="mb-5"
              />
            )}

            {apiError && (
              <Alert
                variant="error"
                title="Sign in failed"
                description={apiError}
                className="mb-5"
              />
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <Input
                label="Student ID / Admin ID"
                name="studentId"
                autoComplete="username"
                placeholder="መርሐ/0001/19 or ADMIN-ID"
                value={studentId}
                onChange={(e) => {
                  setStudentId(e.target.value);
                  if (errors.studentId) setErrors((p) => ({ ...p, studentId: undefined }));
                }}
                error={errors.studentId}
                leftIcon={<IdCard className="h-4 w-4" />}
                required
                autoFocus
              />

              <Input
                label="Password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errors.password) setErrors((p) => ({ ...p, password: undefined }));
                }}
                error={errors.password}
                leftIcon={<Lock className="h-4 w-4" />}
                rightElement={
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="cursor-pointer rounded-lg p-1 text-slate-400 transition hover:text-slate-700"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                }
                required
              />

              <Button
                type="submit"
                size="lg"
                loading={submitting}
                className="mt-2 w-full"
              >
                Sign In
              </Button>
            </form>
          </div>
        </main>

        <p className="text-center text-xs text-slate-400">
          Need an account or password reset? Contact your system administrator.
        </p>
      </div>
    </div>
  );
}
