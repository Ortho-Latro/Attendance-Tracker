import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import type { AttendanceRecord } from '../../types';
import { ATTENDANCE_STATUSES, STATUS_META } from '../../utils/constants';

export function AttendanceStatusChart({ records }: { records: AttendanceRecord[] }) {
  const counts = {
    present: 0,
    late: 0,
    absent: 0,
    excused: 0,
  };
  for (const r of records) {
    if (r.status in counts) counts[r.status]++;
  }
  const total = records.length;

  const data = ATTENDANCE_STATUSES.map((status) => ({
    key: status,
    name: STATUS_META[status].label,
    value: counts[status],
    color: STATUS_META[status].chart,
  })).filter((d) => d.value > 0);

  if (total === 0) {
    return (
      <div className="flex h-52 items-center justify-center text-sm text-slate-400">
        No attendance data yet.
      </div>
    );
  }

  const attendanceRate = Math.round(((counts.present + counts.late) / total) * 100);

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
      <div className="relative h-48 w-48 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={56}
              outerRadius={80}
              paddingAngle={2}
              strokeWidth={0}
            >
              {data.map((entry) => (
                <Cell key={entry.key} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                borderRadius: '12px',
                border: '1px solid #e2e8f0',
                fontSize: '12px',
                boxShadow: '0 4px 12px rgba(15,23,42,0.08)',
              }}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-2xl font-extrabold text-slate-900">
            {attendanceRate}%
          </span>
          <span className="text-[11px] font-medium text-slate-500">Attended</span>
        </div>
      </div>

      <div className="grid w-full flex-1 grid-cols-2 gap-2.5 sm:grid-cols-1">
        {ATTENDANCE_STATUSES.map((status) => {
          const meta = STATUS_META[status];
          const count = counts[status];
          const pct = total > 0 ? Math.round((count / total) * 100) : 0;
          return (
            <div
              key={status}
              className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2"
            >
              <div className="flex items-center gap-2">
                <span className={`h-2.5 w-2.5 rounded-full ${meta.dot}`} aria-hidden="true" />
                <span className="text-xs font-semibold text-slate-700">{meta.label}</span>
              </div>
              <div className="text-right">
                <span className="text-sm font-bold text-slate-900">{count}</span>
                <span className="ml-1.5 text-[11px] text-slate-500">({pct}%)</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
