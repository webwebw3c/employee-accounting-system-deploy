PRAGMA foreign_keys = ON;

DROP TABLE IF EXISTS notifications;
DROP TABLE IF EXISTS invitations;
DROP TABLE IF EXISTS test_results;
DROP TABLE IF EXISTS test_links;
DROP TABLE IF EXISTS test_questions;
DROP TABLE IF EXISTS test_categories;
DROP TABLE IF EXISTS attendance_records;
DROP TABLE IF EXISTS leave_requests;
DROP TABLE IF EXISTS audit_logs;
DROP TABLE IF EXISTS reports_meta;
DROP TABLE IF EXISTS vacations;
DROP TABLE IF EXISTS absence_types;
DROP TABLE IF EXISTS employment_history;
DROP TABLE IF EXISTS employees;
DROP TABLE IF EXISTS schedules;
DROP TABLE IF EXISTS employee_statuses;
DROP TABLE IF EXISTS positions;
DROP TABLE IF EXISTS departments;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS roles;

CREATE TABLE roles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  description TEXT
);

CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  fullName TEXT NOT NULL,
  username TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL UNIQUE,
  passwordHash TEXT NOT NULL,
  isActive INTEGER NOT NULL DEFAULT 1,
  roleId INTEGER NOT NULL,
  createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (roleId) REFERENCES roles(id)
);

CREATE TABLE departments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  code TEXT NOT NULL UNIQUE,
  description TEXT,
  createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE positions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  grade TEXT,
  description TEXT,
  createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (name, grade)
);

CREATE TABLE employee_statuses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  description TEXT
);

CREATE TABLE schedules (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  weeklyHours INTEGER NOT NULL,
  description TEXT
);

CREATE TABLE employees (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  userId INTEGER UNIQUE,
  managerUserId INTEGER,
  personnelNumber TEXT NOT NULL UNIQUE,
  iin TEXT UNIQUE,
  lastName TEXT NOT NULL,
  firstName TEXT NOT NULL,
  middleName TEXT,
  gender TEXT NOT NULL,
  birthDate DATETIME NOT NULL,
  phone TEXT,
  email TEXT,
  address TEXT,
  education TEXT,
  workExperienceY INTEGER NOT NULL DEFAULT 0,
  hireDate DATETIME NOT NULL,
  dismissalDate DATETIME,
  employmentType TEXT NOT NULL,
  photoUrl TEXT,
  referenceFaceSignature TEXT,
  note TEXT,
  departmentId INTEGER NOT NULL,
  positionId INTEGER NOT NULL,
  statusId INTEGER NOT NULL,
  scheduleId INTEGER,
  createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deletedAt DATETIME,
  FOREIGN KEY (userId) REFERENCES users(id),
  FOREIGN KEY (managerUserId) REFERENCES users(id),
  FOREIGN KEY (departmentId) REFERENCES departments(id),
  FOREIGN KEY (positionId) REFERENCES positions(id),
  FOREIGN KEY (statusId) REFERENCES employee_statuses(id),
  FOREIGN KEY (scheduleId) REFERENCES schedules(id)
);

CREATE TABLE employment_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  employeeId INTEGER NOT NULL,
  changedByUserId INTEGER NOT NULL,
  changeType TEXT NOT NULL,
  fromDepartmentId INTEGER,
  toDepartmentId INTEGER,
  fromPositionId INTEGER,
  toPositionId INTEGER,
  fromStatusId INTEGER,
  toStatusId INTEGER,
  effectiveDate DATETIME NOT NULL,
  comment TEXT,
  createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (employeeId) REFERENCES employees(id) ON DELETE CASCADE,
  FOREIGN KEY (changedByUserId) REFERENCES users(id),
  FOREIGN KEY (fromDepartmentId) REFERENCES departments(id),
  FOREIGN KEY (toDepartmentId) REFERENCES departments(id),
  FOREIGN KEY (fromPositionId) REFERENCES positions(id),
  FOREIGN KEY (toPositionId) REFERENCES positions(id),
  FOREIGN KEY (fromStatusId) REFERENCES employee_statuses(id),
  FOREIGN KEY (toStatusId) REFERENCES employee_statuses(id)
);

CREATE TABLE absence_types (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  code TEXT NOT NULL UNIQUE,
  description TEXT
);

CREATE TABLE vacations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  employeeId INTEGER NOT NULL,
  absenceTypeId INTEGER NOT NULL,
  startDate DATETIME NOT NULL,
  endDate DATETIME NOT NULL,
  reason TEXT,
  approvedByUserId INTEGER,
  createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (employeeId) REFERENCES employees(id) ON DELETE CASCADE,
  FOREIGN KEY (absenceTypeId) REFERENCES absence_types(id),
  FOREIGN KEY (approvedByUserId) REFERENCES users(id)
);

CREATE TABLE leave_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  employeeId INTEGER NOT NULL,
  absenceTypeId INTEGER NOT NULL,
  startDate DATETIME NOT NULL,
  endDate DATETIME NOT NULL,
  reason TEXT,
  status TEXT NOT NULL DEFAULT 'PENDING',
  requestedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  reviewedAt DATETIME,
  reviewedByUserId INTEGER,
  reviewComment TEXT,
  FOREIGN KEY (employeeId) REFERENCES employees(id) ON DELETE CASCADE,
  FOREIGN KEY (absenceTypeId) REFERENCES absence_types(id),
  FOREIGN KEY (reviewedByUserId) REFERENCES users(id)
);

CREATE TABLE attendance_records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  employeeId INTEGER NOT NULL,
  userId INTEGER NOT NULL,
  checkInAt DATETIME NOT NULL,
  checkOutAt DATETIME,
  checkInPhotoUrl TEXT,
  checkOutPhotoUrl TEXT,
  checkInFaceSignature TEXT,
  verificationScore REAL,
  verificationPassed INTEGER NOT NULL DEFAULT 0,
  verificationMethod TEXT,
  location TEXT,
  status TEXT NOT NULL DEFAULT 'IN_PROGRESS',
  createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (employeeId) REFERENCES employees(id) ON DELETE CASCADE,
  FOREIGN KEY (userId) REFERENCES users(id)
);

CREATE TABLE invitations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  token TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL,
  fullName TEXT NOT NULL,
  roleId INTEGER NOT NULL,
  departmentId INTEGER,
  positionId INTEGER,
  managerUserId INTEGER,
  expiresAt DATETIME NOT NULL,
  isUsed INTEGER NOT NULL DEFAULT 0,
  usedAt DATETIME,
  createdByUserId INTEGER NOT NULL,
  createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (roleId) REFERENCES roles(id),
  FOREIGN KEY (departmentId) REFERENCES departments(id),
  FOREIGN KEY (positionId) REFERENCES positions(id),
  FOREIGN KEY (managerUserId) REFERENCES users(id),
  FOREIGN KEY (createdByUserId) REFERENCES users(id)
);

CREATE TABLE test_categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  positionTitle TEXT
);

CREATE TABLE test_questions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  categoryId INTEGER NOT NULL,
  questionText TEXT NOT NULL,
  optionA TEXT NOT NULL,
  optionB TEXT NOT NULL,
  optionC TEXT NOT NULL,
  optionD TEXT NOT NULL,
  correctOption TEXT NOT NULL,
  explanation TEXT,
  sortOrder INTEGER NOT NULL DEFAULT 0,
  isActive INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (categoryId) REFERENCES test_categories(id) ON DELETE CASCADE
);

CREATE TABLE test_links (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  token TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  expiresAt DATETIME,
  isActive INTEGER NOT NULL DEFAULT 1,
  createdByUserId INTEGER,
  createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (createdByUserId) REFERENCES users(id)
);

CREATE TABLE test_results (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  testLinkId INTEGER,
  categoryId INTEGER NOT NULL,
  fullName TEXT NOT NULL,
  email TEXT NOT NULL,
  desiredPosition TEXT NOT NULL,
  score INTEGER NOT NULL,
  totalQuestions INTEGER NOT NULL,
  percentage REAL NOT NULL,
  passed INTEGER NOT NULL DEFAULT 0,
  answersJson TEXT NOT NULL,
  startedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  finishedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ipAddress TEXT,
  FOREIGN KEY (testLinkId) REFERENCES test_links(id) ON DELETE SET NULL,
  FOREIGN KEY (categoryId) REFERENCES test_categories(id)
);

CREATE TABLE notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  userId INTEGER NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  link TEXT,
  isRead INTEGER NOT NULL DEFAULT 0,
  createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE reports_meta (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  format TEXT NOT NULL,
  generatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  generatedBy INTEGER,
  filtersJson TEXT
);

CREATE TABLE audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  userId INTEGER,
  action TEXT NOT NULL,
  entity TEXT NOT NULL,
  entityId TEXT,
  details TEXT,
  ipAddress TEXT,
  createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (userId) REFERENCES users(id)
);

CREATE INDEX idx_employees_fullname ON employees(lastName, firstName);
CREATE INDEX idx_employees_department ON employees(departmentId);
CREATE INDEX idx_employees_position ON employees(positionId);
CREATE INDEX idx_employees_status ON employees(statusId);
CREATE INDEX idx_employees_manager ON employees(managerUserId);

CREATE INDEX idx_employment_history_employee ON employment_history(employeeId);
CREATE INDEX idx_employment_history_date ON employment_history(effectiveDate);

CREATE INDEX idx_vacations_employee ON vacations(employeeId);
CREATE INDEX idx_vacations_period ON vacations(startDate, endDate);

CREATE INDEX idx_leave_requests_employee ON leave_requests(employeeId);
CREATE INDEX idx_leave_requests_status ON leave_requests(status);

CREATE INDEX idx_attendance_employee ON attendance_records(employeeId, checkInAt);
CREATE INDEX idx_attendance_status ON attendance_records(status);

CREATE INDEX idx_invitations_email ON invitations(email);
CREATE INDEX idx_invitations_expires ON invitations(expiresAt);

CREATE INDEX idx_test_questions_category ON test_questions(categoryId, isActive);
CREATE INDEX idx_test_links_token ON test_links(token);
CREATE INDEX idx_test_links_active ON test_links(isActive);
CREATE INDEX idx_test_results_category ON test_results(categoryId);
CREATE INDEX idx_test_results_finished_at ON test_results(finishedAt);

CREATE INDEX idx_notifications_user ON notifications(userId, isRead);

CREATE INDEX idx_audit_logs_entity ON audit_logs(entity);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(createdAt);
