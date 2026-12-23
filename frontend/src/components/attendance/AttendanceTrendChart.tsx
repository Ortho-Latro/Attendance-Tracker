import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { AttendanceRecord } from '../../types';
import { STATUS_META } from '../../utils/constants';
import { getRecordDateKey } from '../../utils/time';

export function AttendanceTrendChart({ records }: { records: AttendanceRecord[] }) {
  const byDate = new Map<
    string,
    { date: string; label: string; present: number; late: number; absent: number; excused: number }
  >();

  for (const r of records) {
    const key = getRecordDateKey(r.date);
    if (!key) continue;
    if (!byDate.has(key)) {
      const [, m, d] = key.split('-');
      byDate.set(key, {
        date: key,
        label: `${m}/${d}`,
        present: 0,
        late: 0,
        absent: 0,
        excused: 0,
      });
    }
    const bucket = byDate.get(key)!;
    bucket[r.status]++;
  }

  const data = Array.from(byDate.values())
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-14);

  if (data.length === 0) {
    return (
      <div className="flex h-52 items-center justify-center text-sm text-slate-400">
        Attendance trends will appear once records are logged.
      </div>
    );
  }

  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: '#64748b' }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fontSize: 11, fill: '#64748b' }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{
              borderRadius: '12px',
              border: '1px solid #e2e8f0',
              fontSize: '12px',
              boxShadow: '0 4px 12px rgba(15,23,42,0.08)',
            }}
          />
          <Bar dataKey="present" name="Present" stackId="a" fill={STATUS_META.present.chart} radius={[0, 0, 0, 0]} />
          <Bar dataKey="late" name="Late" stackId="a" fill={STATUS_META.late.chart} />
          <Bar dataKey="excused" name="Excused" stackId="a" fill={STATUS_META.excused.chart} />
          <Bar dataKey="absent" name="Absent" stackId="a" fill={STATUS_META.absent.chart} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
