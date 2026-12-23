import React from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info } from 'lucide-react';

type AlertVariant = 'error' | 'warning' | 'success' | 'info';

const STYLES: Record<AlertVariant, { wrap: string; icon: React.ReactNode; title: string; desc: string }> = {
  error: {
    wrap: 'border-rose-200 bg-rose-50',
    icon: <AlertCircle className="h-5 w-5 text-rose-600" aria-hidden="true" />,
    title: 'text-rose-900',
    desc: 'text-rose-700',
  },
  warning: {
    wrap: 'border-amber-200 bg-amber-50',
    icon: <AlertTriangle className="h-5 w-5 text-amber-600" aria-hidden="true" />,
    title: 'text-amber-900',
    desc: 'text-amber-800',
  },
  success: {
    wrap: 'border-emerald-200 bg-emerald-50',
    icon: <CheckCircle2 className="h-5 w-5 text-emerald-600" aria-hidden="true" />,
    title: 'text-emerald-900',
    desc: 'text-emerald-800',
  },
  info: {
    wrap: 'border-sky-200 bg-sky-50',
    icon: <Info className="h-5 w-5 text-sky-600" aria-hidden="true" />,
    title: 'text-sky-900',
    desc: 'text-sky-800',
  },
};

export function Alert({
  variant = 'info',
  title,
  description,
  action,
  className = '',
}: {
  variant?: AlertVariant;
  title?: string;
  description: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  const s = STYLES[variant];
  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-3 rounded-xl border p-3.5 ${s.wrap} ${className}`}
    >
      <span className="mt-0.5 shrink-0">{s.icon}</span>
      <div className="min-w-0 flex-1">
        {title && <p className={`text-sm font-semibold ${s.title}`}>{title}</p>}
        <div className={`text-xs leading-relaxed ${title ? 'mt-0.5' : ''} ${s.desc}`}>
          {description}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
