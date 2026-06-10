import { Parser } from 'json2csv';
import { prisma } from '../config/prisma';

export async function getEmployeesByDepartmentReport() {
  const rows = await prisma.employee.findMany({
    where: { deletedAt: null },
    include: {
      department: true,
      position: true,
      status: true
    },
    orderBy: [{ department: { name: 'asc' } }, { lastName: 'asc' }]
  });

  return rows.map((row) => ({
    personnelNumber: row.personnelNumber,
    fullName: `${row.lastName} ${row.firstName} ${row.middleName ?? ''}`.trim(),
    department: row.department.name,
    position: row.position.name,
    status: row.status.name,
    hireDate: row.hireDate.toISOString().substring(0, 10)
  }));
}

export async function getDismissedEmployeesReport() {
  const rows = await prisma.employee.findMany({
    where: { dismissalDate: { not: null }, deletedAt: null },
    include: { department: true, position: true },
    orderBy: { dismissalDate: 'desc' }
  });

  return rows.map((row) => ({
    personnelNumber: row.personnelNumber,
    fullName: `${row.lastName} ${row.firstName} ${row.middleName ?? ''}`.trim(),
    department: row.department.name,
    position: row.position.name,
    dismissalDate: row.dismissalDate?.toISOString().substring(0, 10) ?? ''
  }));
}

export async function getActiveVacationsReport() {
  const today = new Date();

  const rows = await prisma.vacation.findMany({
    where: {
      employee: { deletedAt: null },
      startDate: { lte: today },
      endDate: { gte: today }
    },
    include: {
      employee: true,
      absenceType: true
    },
    orderBy: { startDate: 'asc' }
  });

  return rows.map((row) => ({
    employee: `${row.employee.lastName} ${row.employee.firstName}`,
    personnelNumber: row.employee.personnelNumber,
    absenceType: row.absenceType.name,
    startDate: row.startDate.toISOString().substring(0, 10),
    endDate: row.endDate.toISOString().substring(0, 10)
  }));
}

export function convertToCsv(data: Record<string, unknown>[]): string {
  const parser = new Parser({ withBOM: true });
  return parser.parse(data);
}
