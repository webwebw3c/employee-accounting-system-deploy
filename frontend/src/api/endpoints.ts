import { apiClient } from './client';
import {
  AttendanceRecord,
  AttendanceTodayItem,
  AuditLog,
  DashboardStats,
  Department,
  Employee,
  EmploymentHistory,
  Invitation,
  LeaveRequest,
  LoginResponse,
  LookupOptions,
  NotificationItem,
  PaginatedResponse,
  Position,
  TestCategory,
  TestLink,
  TestQuestion,
  TestResult,
  User,
  Vacation,
  WorkspaceSummary
} from '../types';

export const authApi = {
  login: async (username: string, password: string) => {
    const { data } = await apiClient.post<LoginResponse>('/auth/login', { username, password });
    return data;
  },
  me: async () => {
    const { data } = await apiClient.get<{ id: number; username: string; fullName: string; email: string; role: string; employeeId?: number | null }>('/auth/me');
    return data;
  },
  logout: async () => {
    const { data } = await apiClient.post('/auth/logout');
    return data;
  }
};

export const registrationApi = {
  validateToken: async (token: string) => {
    const { data } = await apiClient.get<Invitation>(`/register/validate/${token}`);
    return data;
  },
  complete: async (payload: Record<string, unknown>) => {
    const { data } = await apiClient.post<LoginResponse>('/register/complete', payload);
    return data;
  }
};

export const lookupApi = {
  getOptions: async () => {
    const { data } = await apiClient.get<LookupOptions>('/lookup/options');
    return data;
  }
};

export const dashboardApi = {
  getStats: async () => {
    const { data } = await apiClient.get<DashboardStats>('/dashboard');
    return data;
  }
};

export const departmentsApi = {
  list: async () => {
    const { data } = await apiClient.get<Department[]>('/departments');
    return data;
  },
  create: async (payload: Partial<Department>) => {
    const { data } = await apiClient.post<Department>('/departments', payload);
    return data;
  },
  update: async (id: number, payload: Partial<Department>) => {
    const { data } = await apiClient.put<Department>(`/departments/${id}`, payload);
    return data;
  },
  remove: async (id: number) => {
    const { data } = await apiClient.delete(`/departments/${id}`);
    return data;
  }
};

export const positionsApi = {
  list: async () => {
    const { data } = await apiClient.get<Position[]>('/positions');
    return data;
  },
  create: async (payload: Partial<Position>) => {
    const { data } = await apiClient.post<Position>('/positions', payload);
    return data;
  },
  update: async (id: number, payload: Partial<Position>) => {
    const { data } = await apiClient.put<Position>(`/positions/${id}`, payload);
    return data;
  },
  remove: async (id: number) => {
    const { data } = await apiClient.delete(`/positions/${id}`);
    return data;
  }
};

export const employeesApi = {
  list: async (params: Record<string, unknown>) => {
    const { data } = await apiClient.get<PaginatedResponse<Employee>>('/employees', { params });
    return data;
  },
  getById: async (id: number) => {
    const { data } = await apiClient.get<Employee & { histories: EmploymentHistory[]; vacations: Vacation[]; leaveRequests: LeaveRequest[]; attendanceRecords: AttendanceRecord[] }>(`/employees/${id}`);
    return data;
  },
  create: async (payload: Partial<Employee>) => {
    const { data } = await apiClient.post<Employee>('/employees', payload);
    return data;
  },
  update: async (id: number, payload: Partial<Employee>) => {
    const { data } = await apiClient.put<Employee>(`/employees/${id}`, payload);
    return data;
  },
  remove: async (id: number) => {
    const { data } = await apiClient.delete(`/employees/${id}`);
    return data;
  },
  getStructure: async () => {
    const { data } = await apiClient.get('/employees/structure');
    return data;
  }
};

export const vacationsApi = {
  list: async (params: Record<string, unknown>) => {
    const { data } = await apiClient.get<PaginatedResponse<Vacation>>('/vacations', { params });
    return data;
  },
  create: async (payload: Partial<Vacation>) => {
    const { data } = await apiClient.post<Vacation>('/vacations', payload);
    return data;
  },
  update: async (id: number, payload: Partial<Vacation>) => {
    const { data } = await apiClient.put<Vacation>(`/vacations/${id}`, payload);
    return data;
  },
  remove: async (id: number) => {
    const { data } = await apiClient.delete(`/vacations/${id}`);
    return data;
  }
};

export const leaveRequestsApi = {
  my: async () => {
    const { data } = await apiClient.get<LeaveRequest[]>('/leave-requests/my');
    return data;
  },
  createMy: async (payload: Record<string, unknown>) => {
    const { data } = await apiClient.post<LeaveRequest>('/leave-requests/my', payload);
    return data;
  },
  pending: async () => {
    const { data } = await apiClient.get<LeaveRequest[]>('/leave-requests/pending');
    return data;
  },
  review: async (id: number, decision: 'APPROVE' | 'REJECT', reviewComment?: string) => {
    const { data } = await apiClient.patch<LeaveRequest>(`/leave-requests/${id}/review`, { decision, reviewComment });
    return data;
  }
};

export const attendanceApi = {
  my: async () => {
    const { data } = await apiClient.get<AttendanceRecord[]>('/attendance/my');
    return data;
  },
  checkIn: async (payload: { checkInPhotoUrl?: string; faceSignature: string; location?: string }) => {
    const { data } = await apiClient.post<AttendanceRecord>('/attendance/check-in', payload);
    return data;
  },
  checkOut: async (payload: { checkOutPhotoUrl?: string }) => {
    const { data } = await apiClient.post<AttendanceRecord>('/attendance/check-out', payload);
    return data;
  },
  today: async () => {
    const { data } = await apiClient.get<AttendanceTodayItem[]>('/attendance/today');
    return data;
  }
};

export const invitationsApi = {
  list: async () => {
    const { data } = await apiClient.get<Invitation[]>('/invitations');
    return data;
  },
  create: async (payload: Record<string, unknown>) => {
    const { data } = await apiClient.post<Invitation>('/invitations', payload);
    return data;
  }
};

export const testingApi = {
  publicInfo: async (token: string) => {
    const { data } = await apiClient.get<{ link: Pick<TestLink, 'token' | 'title' | 'expiresAt'>; categories: TestCategory[] }>(`/tests/public/${token}`);
    return data;
  },
  publicQuestions: async (token: string, categoryId: number) => {
    const { data } = await apiClient.get<TestQuestion[]>(`/tests/public/${token}/questions`, { params: { categoryId } });
    return data;
  },
  submitPublic: async (token: string, payload: Record<string, unknown>) => {
    const { data } = await apiClient.post<Pick<TestResult, 'id' | 'fullName' | 'score' | 'totalQuestions' | 'percentage' | 'passed' | 'desiredPosition'> & { category: string }>(`/tests/public/${token}/submit`, payload);
    return data;
  },
  categories: async () => {
    const { data } = await apiClient.get<TestCategory[]>('/tests/categories');
    return data;
  },
  links: async () => {
    const { data } = await apiClient.get<TestLink[]>('/tests/links');
    return data;
  },
  createLink: async (payload: { title: string; expiresInDays?: number }) => {
    const { data } = await apiClient.post<TestLink>('/tests/links', payload);
    return data;
  },
  toggleLink: async (id: number) => {
    const { data } = await apiClient.patch<TestLink>(`/tests/links/${id}/toggle`);
    return data;
  },
  deleteLink: async (id: number) => {
    const { data } = await apiClient.delete(`/tests/links/${id}`);
    return data;
  },
  results: async (params: Record<string, unknown>) => {
    const { data } = await apiClient.get<TestResult[]>('/tests/results', { params });
    return data;
  },
  deleteResult: async (id: number) => {
    const { data } = await apiClient.delete(`/tests/results/${id}`);
    return data;
  },
  clearResults: async (failedOnly = false) => {
    const { data } = await apiClient.delete<{ deleted: number }>('/tests/results', { params: { failedOnly } });
    return data;
  }
};

export const notificationsApi = {
  my: async () => {
    const { data } = await apiClient.get<NotificationItem[]>('/notifications/my');
    return data;
  },
  read: async (id: number) => {
    const { data } = await apiClient.patch(`/notifications/${id}/read`);
    return data;
  },
  readAll: async () => {
    const { data } = await apiClient.patch('/notifications/read-all');
    return data;
  },
  clear: async () => {
    const { data } = await apiClient.delete<{ message: string; deleted: number }>('/notifications/clear');
    return data;
  }
};

export const workspaceApi = {
  summary: async () => {
    const { data } = await apiClient.get<WorkspaceSummary>('/my-workspace/summary');
    return data;
  }
};

export const reportsApi = {
  employeesByDepartment: async () => {
    const { data } = await apiClient.get<Record<string, unknown>[]>('/reports/employees-by-department');
    return data;
  },
  dismissed: async () => {
    const { data } = await apiClient.get<Record<string, unknown>[]>('/reports/dismissed');
    return data;
  },
  activeVacations: async () => {
    const { data } = await apiClient.get<Record<string, unknown>[]>('/reports/active-vacations');
    return data;
  }
};

export const auditApi = {
  list: async (params: Record<string, unknown>) => {
    const { data } = await apiClient.get<PaginatedResponse<AuditLog>>('/audit-logs', { params });
    return data;
  },
  clear: async () => {
    const { data } = await apiClient.delete<{ message: string; deleted: number }>('/audit-logs/clear');
    return data;
  }
};

export const usersApi = {
  list: async () => {
    const { data } = await apiClient.get<User[]>('/users');
    return data;
  },
  roles: async () => {
    const { data } = await apiClient.get('/users/roles');
    return data;
  },
  create: async (payload: Record<string, unknown>) => {
    const { data } = await apiClient.post<User>('/users', payload);
    return data;
  },
  update: async (id: number, payload: Record<string, unknown>) => {
    const { data } = await apiClient.put<User>(`/users/${id}`, payload);
    return data;
  },
  remove: async (id: number) => {
    const { data } = await apiClient.delete(`/users/${id}`);
    return data;
  }
};
