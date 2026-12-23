import type {
  CreateStudentPayload,
  CreateStudentResponse,
  StudentDetailResponse,
  StudentsListResponse,
} from '../types';
import { apiRequest } from './client';

export function createStudent(payload: CreateStudentPayload): Promise<CreateStudentResponse> {
  return apiRequest<CreateStudentResponse>('/api/admin/students', {
    method: 'POST',
    body: {
      fullName: payload.fullName.trim(),
      password: payload.password,
      className: payload.className.trim(),
    },
  });
}

export function getAllStudents(): Promise<StudentsListResponse> {
  return apiRequest<StudentsListResponse>('/api/admin/students');
}

export function getStudentById(studentId: string): Promise<StudentDetailResponse> {
  return apiRequest<StudentDetailResponse>(
    `/api/admin/students/${encodeURIComponent(studentId)}`,
  );
}
