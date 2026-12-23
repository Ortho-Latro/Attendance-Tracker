import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CalendarClock,
  CalendarPlus,
  Eye,
  Pencil,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { getAllStudents } from '../../api/admin';
import { ApiError } from '../../api/client';
import { deleteSchedule, getAllSchedules } from '../../api/schedules';
import type { ScheduleRecord } from '../../types';
import { DAY_SHORT_MAP } from '../../utils/constants';
import { evaluateLiveWindow, formatDisplayDate } from '../../utils/time';
import { useToast } from '../../context/ToastContext';
import { RegularScheduleModal } from '../../components/schedules/RegularScheduleModal';
import { ScheduleDetailModal } from '../../components/schedules/ScheduleDetailModal';
import { TemporaryOverrideModal } from '../../components/schedules/TemporaryOverrideModal';
import { Alert } from '../../components/ui/Alert';
import { Badge, LiveWindowBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { EmptyState } from '../../components/ui/EmptyState';
import { Spinner } from '../../components/ui/Spinner';
import { WindowTimelineBar } from '../../components/ui/WindowTimelineBar';

export function SchedulesPage() {
  const toast = useToast();
  const [schedules, setSchedules] = useState<ScheduleRecord[]>([]);
  const [studentClasses, setStudentClasses] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => new Date());

  const [regularModalOpen, setRegularModalOpen] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState<ScheduleRecord | null>(null);
  const [overrideModalOpen, setOverrideModalOpen] = useState(false);
  const [overrideDefaultClass, setOverrideDefaultClass] = useState<string | undefined>();
  const [viewingClassName, setViewingClassName] = useState<string | null>(null);

  const [deletingSchedule, setDeletingSchedule] = useState<ScheduleRecord | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [scRes, stuRes] = await Promise.all([
        getAllSchedules(),
        getAllStudents().catch(() => ({ list: [] })),
      ]);
      setSchedules(scRes.data || []);
      setStudentClasses(Array.from(new Set((stuRes.list || []).map((s) => s.className))));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load schedules.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const classSuggestions = useMemo(() => {
    const set = new Set<string>(studentClasses);
    for (const s of schedules) set.add(s.className);
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [studentClasses, schedules]);

  const upsertLocalSchedule = (updated: ScheduleRecord) => {
    setSchedules((prev) => {
      const idx = prev.findIndex((s) => s._id === updated._id || s.className === updated.className);
      if (idx >= 0) {
        return prev.map((s, i) => (i === idx ? updated : s));
      }
      return [updated, ...prev];
    });
  };

  const handleDeleteConfirm = async () => {
    if (!deletingSchedule) return;
    setDeleteLoading(true);
    setDeleteError(null);
    try {
      await deleteSchedule(deletingSchedule.className);
      setSchedules((prev) => prev.filter((s) => s._id !== deletingSchedule._id));
      toast.success('Schedule deleted', `Removed schedule for ${deletingSchedule.className}.`);
      setDeletingSchedule(null);
    } catch (err) {
      setDeleteError(err instanceof ApiError ? err.message : 'Failed to delete schedule.');
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Class Schedules
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Configure weekly regular schedules and date-bounded temporary overrides (EAT timezone).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="outline" onClick={loadData} icon={<RefreshCw className="h-4 w-4" />}>
            Refresh
          </Button>
          <Button
            variant="outline"
            disabled={schedules.length === 0}
            onClick={() => {
              setOverrideDefaultClass(undefined);
              setOverrideModalOpen(true);
            }}
            icon={<CalendarPlus className="h-4 w-4" />}
          >
            Add Override
          </Button>
          <Button
            onClick={() => {
              setEditingSchedule(null);
              setRegularModalOpen(true);
            }}
            icon={<Plus className="h-4 w-4" />}
          >
            New Schedule
          </Button>
        </div>
      </div>

      {error && (
        <Alert
          variant="error"
          title="Could not load schedules"
          description={error}
          action={<Button size="sm" variant="outline" onClick={loadData}>Retry</Button>}
        />
      )}

      {loading ? (
        <Card>
          <Spinner label="Loading class schedules..." />
        </Card>
      ) : schedules.length === 0 ? (
        <Card>
          <EmptyState
            icon={<CalendarClock className="h-6 w-6" />}
            title="No schedules configured yet"
            description="Create a regular class schedule so students can check in during class windows."
            action={
              <Button
                onClick={() => {
                  setEditingSchedule(null);
                  setRegularModalOpen(true);
                }}
                icon={<Plus className="h-4 w-4" />}
              >
                Create First Schedule
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {schedules.map((schedule) => {
            const live = evaluateLiveWindow(schedule, now);
            return (
              <Card key={schedule._id} className="flex flex-col">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-lg font-bold text-slate-900">
                        {schedule.className}
                      </h2>
                      <LiveWindowBadge live={live} />
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">{live.label}</p>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setViewingClassName(schedule.className)}
                      aria-label={`View details for ${schedule.className}`}
                      title="View details"
                      className="cursor-pointer rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOverrideDefaultClass(schedule.className);
                        setOverrideModalOpen(true);
                      }}
                      aria-label={`Add temporary override for ${schedule.className}`}
                      title="Add override"
                      className="cursor-pointer rounded-lg p-1.5 text-slate-500 transition hover:bg-amber-50 hover:text-amber-700"
                    >
                      <CalendarPlus className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingSchedule(schedule);
                        setRegularModalOpen(true);
                      }}
                      aria-label={`Edit schedule for ${schedule.className}`}
                      title="Edit regular schedule"
                      className="cursor-pointer rounded-lg p-1.5 text-slate-500 transition hover:bg-brand-50 hover:text-brand-700"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteError(null);
                        setDeletingSchedule(schedule);
                      }}
                      aria-label={`Delete schedule for ${schedule.className}`}
                      title="Delete schedule"
                      className="cursor-pointer rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="flex-1 space-y-4 p-5">
                  <div className="space-y-3">
                    {schedule.regularSchedule.map((win, idx) => (
                      <div key={idx} className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap gap-1">
                            {win.days.map((d) => (
                              <Badge key={d} tone="brand">
                                {DAY_SHORT_MAP[d]}
                              </Badge>
                            ))}
                          </div>
                          <span className="font-mono text-xs font-semibold text-slate-700">
                            {win.startTime} – {win.endTime}
                          </span>
                        </div>
                        <WindowTimelineBar
                          startTime={win.startTime}
                          lateThreshold={win.lateThreshold}
                          endTime={win.endTime}
                        />
                      </div>
                    ))}
                  </div>

                  {schedule.temporaryOverrides.length > 0 && (
                    <div className="space-y-2 border-t border-slate-100 pt-3">
                      <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-amber-700">
                        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                        Active Overrides ({schedule.temporaryOverrides.length})
                      </p>
                      {schedule.temporaryOverrides.map((ov, idx) => (
                        <div
                          key={ov._id || idx}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50/50 px-3 py-2 text-xs"
                        >
                          <div>
                            <p className="font-semibold text-slate-900">
                              {ov.title || 'Temporary Session'}
                            </p>
                            <p className="text-slate-600">
                              {formatDisplayDate(ov.startDate)} – {formatDisplayDate(ov.endDate)}
                            </p>
                          </div>
                          <span className="font-mono font-semibold text-amber-900">
                            {ov.startTime} – {ov.endTime}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <RegularScheduleModal
        open={regularModalOpen}
        onClose={() => setRegularModalOpen(false)}
        initialSchedule={editingSchedule}
        classSuggestions={classSuggestions}
        onSaved={(saved) => {
          upsertLocalSchedule(saved);
          toast.success(
            editingSchedule ? 'Schedule updated' : 'Schedule created',
            `Configured ${saved.className}.`,
          );
        }}
      />

      <TemporaryOverrideModal
        open={overrideModalOpen}
        onClose={() => setOverrideModalOpen(false)}
        schedules={schedules}
        defaultClassName={overrideDefaultClass}
        onSaved={(saved) => {
          upsertLocalSchedule(saved);
          toast.success('Override added', `Temporary override saved for ${saved.className}.`);
        }}
      />

      <ScheduleDetailModal
        className={viewingClassName}
        onClose={() => setViewingClassName(null)}
      />

      <ConfirmDialog
        open={Boolean(deletingSchedule)}
        onClose={() => setDeletingSchedule(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete Class Schedule"
        description={
          deletingSchedule
            ? `Are you sure you want to delete the entire schedule (including all temporary overrides) for "${deletingSchedule.className}"? Students in this class will not be able to check in until a new schedule is created.`
            : ''
        }
        confirmLabel="Delete Schedule"
        loading={deleteLoading}
        error={deleteError}
      />
    </div>
  );
}
