import type { LoginResponse } from '../types';
import { apiRequest } from './client';

export function login(studentId: string, password: string): Promise<LoginResponse> {
  return apiRequest<LoginResponse>('/api/auth/login', {
    method: 'POST',
    body: { studentId: studentId.trim(), password },
    skipAuth: true,
    skipUnauthorizedHandler: true,
  });
}
