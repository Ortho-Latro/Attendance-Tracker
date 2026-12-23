import type {
  AttendanceListResponse,
  AttendanceMutationResponse,
  UpdateAttendancePayload,
} from '../types';
import { apiRequest } from './client';

export function checkInStudent(studentId: string): Promise<AttendanceMutationResponse> {
  return apiRequest<AttendanceMutationResponse>('/api/attendance', {
    method: 'POST',
    body: { studentId: studentId.trim() },
  });
}

export function fetchAllAttendance(): Promise<AttendanceListResponse> {
  return apiRequest<AttendanceListResponse>('/api/attendance/records');
}

export function getStudentAttendance(studentId: string): Promise<AttendanceListResponse> {
  return apiRequest<AttendanceListResponse>(
    `/api/attendance/student/${encodeURIComponent(studentId)}`,
  );
}

export function updateAttendance(
  studentId: string,
  payload: UpdateAttendancePayload,
): Promise<AttendanceMutationResponse> {
  return apiRequest<AttendanceMutationResponse>(
    `/api/attendance/update/${encodeURIComponent(studentId)}`,
    {
      method: 'PATCH',
      body: payload,
    },
  );
}

export function deleteAttendance(
  studentId: string,
  date: string,
  className?: string,
): Promise<{ success: boolean; message: string }> {
  const params = new URLSearchParams({ date });
  if (className && className.trim()) {
    params.set('className', className.trim());
  }
  return apiRequest<{ success: boolean; message: string }>(
    `/api/attendance/delete/${encodeURIComponent(studentId)}?${params.toString()}`,
    {
      method: 'DELETE',
    },
  );
}
