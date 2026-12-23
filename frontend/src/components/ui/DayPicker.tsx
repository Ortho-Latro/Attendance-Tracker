import type { DayOfWeek } from '../../types';
import { DAY_SHORT_MAP, DAYS_OF_WEEK } from '../../utils/constants';

export function DayPicker({
  value,
  onChange,
  error,
  label = 'Days of Week',
}: {
  value: DayOfWeek[];
  onChange: (days: DayOfWeek[]) => void;
  error?: string;
  label?: string;
}) {
  const toggleDay = (day: DayOfWeek) => {
    if (value.includes(day)) {
      onChange(value.filter((d) => d !== day));
    } else {
      onChange(DAYS_OF_WEEK.filter((d) => d === day || value.includes(d)));
    }
  };

  const selectWeekdays = () => {
    onChange(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']);
  };

  const selectWeekend = () => {
    onChange(['Saturday', 'Sunday']);
  };

  return (
    <fieldset>
      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
        <legend className="text-sm font-medium text-slate-700">
          {label} <span className="text-rose-500">*</span>
        </legend>
        <div className="flex items-center gap-2 text-xs">
          <button
            type="button"
            onClick={selectWeekdays}
            className="cursor-pointer font-medium text-brand-700 hover:underline"
          >
            Weekdays
          </button>
          <span className="text-slate-300">•</span>
          <button
            type="button"
            onClick={selectWeekend}
            className="cursor-pointer font-medium text-brand-700 hover:underline"
          >
            Weekend
          </button>
          {value.length > 0 && (
            <>
              <span className="text-slate-300">•</span>
              <button
                type="button"
                onClick={() => onChange([])}
                className="cursor-pointer font-medium text-slate-500 hover:text-slate-700"
              >
                Clear
              </button>
            </>
          )}
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {DAYS_OF_WEEK.map((day) => {
          const selected = value.includes(day);
          return (
            <button
              key={day}
              type="button"
              onClick={() => toggleDay(day)}
              aria-pressed={selected}
              className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                selected
                  ? 'border-brand-600 bg-brand-700 text-white shadow-xs'
                  : 'border-slate-300 bg-white text-slate-600 hover:border-slate-400 hover:bg-slate-50'
              }`}
            >
              {DAY_SHORT_MAP[day]}
            </button>
          );
        })}
      </div>
      {error && (
        <p role="alert" className="mt-1.5 text-xs font-medium text-rose-600">
          {error}
        </p>
      )}
    </fieldset>
  );
}
