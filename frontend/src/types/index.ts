export type RoleName = 'ADMIN' | 'DIRECTOR' | 'EMPLOYEE' | 'HR' | 'MANAGER' | 'VIEWER';
export type EffectiveRoleName = 'ADMIN' | 'DIRECTOR' | 'EMPLOYEE';

export function getEffectiveRole(role?: RoleName | string | null): EffectiveRoleName {
  if (role === 'ADMIN') return 'ADMIN';
  if (role === 'EMPLOYEE') return 'EMPLOYEE';
  return 'DIRECTOR';
}

export interface Role {
  id: number;
  name: RoleName;
  description?: string;
}

export interface User {
  id: number;
  fullName: string;
  username: string;
  email: string;
  isActive?: boolean;
  role: Role;
}

export interface LoginResponse {
  token: string;
  user: {
    id: number;
    fullName: string;
    username: string;
    email: string;
    role: RoleName;
    employeeId?: number | null;
  };
}

export interface Department {
  id: number;
  name: string;
  code: string;
  description?: string;
  createdAt?: string;
  updatedAt?: string;
  _count?: {
    employees: number;
  };
}

export interface Position {
  id: number;
  name: string;
  grade?: string;
  description?: string;
  _count?: {
    employees: number;
  };
}

export interface EmployeeStatus {
  id: number;
  name: string;
  description?: string;
}

export interface Schedule {
  id: number;
  name: string;
  weeklyHours: number;
  description?: string;
}

export interface AbsenceType {
  id: number;
  name: string;
  code: string;
  description?: string;
}

export interface Employee {
  id: number;
  userId?: number | null;
  managerUserId?: number | null;
  personnelNumber: string;
  iin?: string;
  lastName: string;
  firstName: string;
  middleName?: string;
  gender: string;
  birthDate: string;
  phone?: string;
  email?: string;
  address?: string;
  education?: string;
  workExperienceY: number;
  hireDate: string;
  dismissalDate?: string | null;
  employmentType: string;
  photoUrl?: string;
  referenceFaceSignature?: string;
  note?: string;
  departmentId: number;
  positionId: number;
  statusId: number;
  scheduleId?: number | null;
  department?: Department;
  position?: Position;
  status?: EmployeeStatus;
  schedule?: Schedule;
  manager?: Pick<User, 'id' | 'fullName' | 'username'>;
  userAccount?: Pick<User, 'id' | 'username' | 'email'>;
  createdAt?: string;
  updatedAt?: string;
}

export interface EmploymentHistory {
  id: number;
  changeType: string;
  effectiveDate: string;
  comment?: string;
  changedBy: {
    id: number;
    fullName: string;
    username: string;
    role: Role;
  };
  fromDepartment?: Department;
  toDepartment?: Department;
  fromPosition?: Position;
  toPosition?: Position;
  toStatus?: EmployeeStatus;
}

export interface Vacation {
  id: number;
  employeeId: number;
  absenceTypeId: number;
  startDate: string;
  endDate: string;
  reason?: string;
  approvedByUserId?: number;
  employee?: Employee;
  absenceType?: AbsenceType;
  approvedBy?: User;
}

export interface LeaveRequest {
  id: number;
  employeeId: number;
  absenceTypeId: number;
  startDate: string;
  endDate: string;
  reason?: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  requestedAt: string;
  reviewedAt?: string | null;
  reviewedByUserId?: number | null;
  reviewComment?: string | null;
  employee?: Employee;
  absenceType?: AbsenceType;
  reviewedBy?: Pick<User, 'id' | 'fullName' | 'username'>;
}

export interface AttendanceRecord {
  id: number;
  employeeId: number;
  userId: number;
  checkInAt: string;
  checkOutAt?: string | null;
  checkInPhotoUrl?: string | null;
  checkOutPhotoUrl?: string | null;
  checkInFaceSignature?: string | null;
  verificationScore?: number | null;
  verificationPassed: boolean;
  verificationMethod?: string | null;
  location?: string | null;
  status: 'IN_PROGRESS' | 'COMPLETED' | 'REJECTED';
}

export interface AttendanceTodayItem {
  id: number;
  personnelNumber: string;
  fullName: string;
  department: string;
  position: string;
  attendanceState: 'ABSENT' | 'AT_WORK' | 'LEFT' | 'REJECTED';
  lastRecord?: AttendanceRecord;
}

export interface Invitation {
  id: number;
  token: string;
  email: string;
  fullName: string;
  roleId: number;
  departmentId?: number | null;
  positionId?: number | null;
  managerUserId?: number | null;
  expiresAt: string;
  isUsed: boolean;
  usedAt?: string | null;
  createdByUserId: number;
  registrationLink?: string;
  role?: Role;
  department?: Department;
  position?: Position;
  manager?: Pick<User, 'id' | 'fullName' | 'username'>;
  createdBy?: Pick<User, 'id' | 'fullName' | 'username'>;
}

export interface NotificationItem {
  id: number;
  userId: number;
  title: string;
  message: string;
  link?: string;
  isRead: boolean;
  createdAt: string;
}

export interface DashboardStats {
  summary: {
    employeesTotal: number;
    departmentsTotal: number;
    positionsTotal: number;
    onVacationTotal: number;
    newEmployeesTotal: number;
    atWorkNow: number;
    pendingLeaveRequests: number;
  };
  employeesByDepartment: Array<{ department: string; count: number }>;
  hiresByMonth: Array<{ month: string; count: number }>;
}

export interface PaginatedResponse<T> {
  items: T[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

export interface AuditLog {
  id: number;
  action: string;
  entity: string;
  entityId?: string;
  details?: string;
  ipAddress?: string;
  createdAt: string;
  user?: {
    id: number;
    fullName: string;
    username: string;
    role: Role;
  };
}

export interface LookupOptions {
  statuses: EmployeeStatus[];
  absenceTypes: AbsenceType[];
  schedules: Schedule[];
  roles: Role[];
  departments: Department[];
  positions: Position[];
  managers: Array<Pick<User, 'id' | 'fullName' | 'username'>>;
}

export interface WorkspaceSummary {
  user: User;
  employee?: Employee;
  notificationsUnread: number;
  attendanceOpen?: AttendanceRecord | null;
  leaveRequests: LeaveRequest[];
}

export interface TestCategory {
  id: number;
  code: 'IT' | 'ACCOUNTING' | 'OPERATIONS';
  name: string;
  description?: string;
  positionTitle?: string;
  questionCount?: number;
  _count?: {
    questions: number;
    results: number;
  };
}

export interface TestQuestion {
  id: number;
  questionText: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  sortOrder: number;
}

export interface TestLink {
  id: number;
  token: string;
  title: string;
  expiresAt?: string | null;
  isActive: boolean;
  createdAt: string;
  publicUrl: string;
  createdBy?: Pick<User, 'id' | 'fullName' | 'username'>;
  _count?: {
    results: number;
  };
}

export interface TestResult {
  id: number;
  testLinkId?: number | null;
  categoryId: number;
  fullName: string;
  email: string;
  desiredPosition: string;
  score: number;
  totalQuestions: number;
  percentage: number;
  passed: boolean;
  answersJson?: string;
  startedAt: string;
  finishedAt: string;
  ipAddress?: string | null;
  category?: TestCategory;
  testLink?: TestLink | null;
}
