import React, { useEffect, useState } from 'react';
import { CheckCircle2, Eye, EyeOff, KeyRound, Sparkles, UserPlus } from 'lucide-react';
import { createStudent } from '../../api/admin';
import { ApiError } from '../../api/client';
import type { AuthUser } from '../../types';
import { generateTempPassword } from '../../utils/validation';
import { Alert } from '../ui/Alert';
import { Button } from '../ui/Button';
import { CopyButton } from '../ui/CopyButton';
import { Input } from '../ui/Input';
import { Modal } from '../ui/Modal';

export function CreateStudentModal({
  open,
  onClose,
  classSuggestions,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  classSuggestions: string[];
  onCreated: (student: AuthUser) => void;
}) {
  const [fullName, setFullName] = useState('');
  const [className, setClassName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(true);
  const [errors, setErrors] = useState<{ fullName?: string; className?: string; password?: string }>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [createdStudent, setCreatedStudent] = useState<{ student: AuthUser; tempPassword: string } | null>(null);

  useEffect(() => {
    if (open) {
      setFullName('');
      setClassName('');
      setPassword('');
      setShowPassword(true);
      setErrors({});
      setApiError(null);
      setCreatedStudent(null);
    }
  }, [open]);

  const validate = () => {
    const next: typeof errors = {};
    if (!fullName.trim()) {
      next.fullName = 'Full name is required.';
    } else if (fullName.trim().length < 2) {
      next.fullName = 'Please enter at least 2 characters.';
    }
    if (!className.trim()) {
      next.className = 'Class name is required.';
    }
    if (!password) {
      next.password = 'Temporary password is required.';
    } else if (password.length < 6) {
      next.password = 'Password must be at least 6 characters.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setApiError(null);
    if (!validate()) return;

    setSubmitting(true);
    try {
      const res = await createStudent({
        fullName: fullName.trim(),
        className: className.trim(),
        password,
      });
      setCreatedStudent({ student: res.student, tempPassword: password });
      onCreated(res.student);
    } catch (err) {
      setApiError(err instanceof ApiError ? err.message : 'Failed to create student.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGenerate = () => {
    setPassword(generateTempPassword(10));
    setShowPassword(true);
    setErrors((prev) => ({ ...prev, password: undefined }));
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={createdStudent ? 'Student Enrolled' : 'Add New Student'}
      description={
        createdStudent
          ? 'Save or share these login credentials with the student.'
          : 'The system will automatically generate an Ethiopian-year student ID (መርሐ/XXXX/YY).'
      }
      size="md"
      footer={
        createdStudent ? (
          <>
            <Button
              variant="outline"
              onClick={() => {
                setFullName('');
                setPassword('');
                setCreatedStudent(null);
                setApiError(null);
              }}
            >
              Add Another
            </Button>
            <Button onClick={onClose}>Done</Button>
          </>
        ) : (
          <>
            <Button variant="outline" onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="create-student-form"
              loading={submitting}
              icon={<UserPlus className="h-4 w-4" />}
            >
              Create Student
            </Button>
          </>
        )
      }
    >
      {createdStudent ? (
        <div className="space-y-4">
          <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-600" aria-hidden="true" />
            <div>
              <p className="text-sm font-bold text-emerald-900">
                {createdStudent.student.fullName}
              </p>
              <p className="text-xs text-emerald-700">
                Assigned to {createdStudent.student.className}
              </p>
            </div>
          </div>

          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Generated Student ID
                </p>
                <p className="mt-0.5 font-mono text-lg font-bold text-slate-900">
                  {createdStudent.student.studentId}
                </p>
              </div>
              <CopyButton value={createdStudent.student.studentId} label="Copy ID" />
            </div>
            <div className="border-t border-slate-200 pt-3 flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Temporary Password
                </p>
                <p className="mt-0.5 font-mono text-sm font-semibold text-slate-900">
                  {createdStudent.tempPassword}
                </p>
              </div>
              <CopyButton value={createdStudent.tempPassword} label="Copy Password" />
            </div>
          </div>
          <p className="text-xs text-slate-500">
            This is the only time the temporary password will be shown.
          </p>
        </div>
      ) : (
        <form id="create-student-form" onSubmit={handleSubmit} noValidate className="space-y-4">
          {apiError && <Alert variant="error" title="Could not create student" description={apiError} />}

          <Input
            label="Full Name"
            placeholder="e.g. Abebe Kebede"
            value={fullName}
            onChange={(e) => {
              setFullName(e.target.value);
              if (errors.fullName) setErrors((p) => ({ ...p, fullName: undefined }));
            }}
            error={errors.fullName}
            required
            autoFocus
          />

          <div>
            <Input
              label="Class Name"
              list="class-suggestions-datalist"
              placeholder="e.g. Grade 10A"
              value={className}
              onChange={(e) => {
                setClassName(e.target.value);
                if (errors.className) setErrors((p) => ({ ...p, className: undefined }));
              }}
              error={errors.className}
              hint={
                classSuggestions.length > 0
                  ? 'Select an existing class or enter a new class name.'
                  : 'Enter the exact class name matching the schedule.'
              }
              required
            />
            <datalist id="class-suggestions-datalist">
              {classSuggestions.map((cls) => (
                <option key={cls} value={cls} />
              ))}
            </datalist>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-sm font-medium text-slate-700">
                Temporary Password <span className="text-rose-500">*</span>
              </span>
              <button
                type="button"
                onClick={handleGenerate}
                className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-brand-700 hover:underline"
              >
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                Generate
              </button>
            </div>
            <Input
              type={showPassword ? 'text' : 'password'}
              placeholder="Minimum 6 characters"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (errors.password) setErrors((p) => ({ ...p, password: undefined }));
              }}
              error={errors.password}
              leftIcon={<KeyRound className="h-4 w-4" />}
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="cursor-pointer rounded-lg p-1 text-slate-400 hover:text-slate-700"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              }
              aria-label="Temporary Password"
            />
          </div>
        </form>
      )}
    </Modal>
  );
}
