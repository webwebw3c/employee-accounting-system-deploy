import { prisma } from '../config/prisma';

export async function getDashboardStats() {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const [employeesTotal, departmentsTotal, positionsTotal, onVacationTotal, newEmployeesTotal, pendingLeaveRequests] =
    await Promise.all([
      prisma.employee.count({ where: { deletedAt: null } }),
      prisma.department.count(),
      prisma.position.count(),
      prisma.employee.count({ where: { statusId: 2, deletedAt: null } }),
      prisma.employee.count({ where: { createdAt: { gte: monthStart }, deletedAt: null } }),
      prisma.leaveRequest.count({ where: { status: 'PENDING', employee: { deletedAt: null } } })
    ]);

  const atWorkNow = await prisma.attendanceRecord.count({
    where: { status: 'IN_PROGRESS', employee: { deletedAt: null } }
  });

  const departmentStats = await prisma.department.findMany({
    include: {
      _count: {
        select: { employees: { where: { deletedAt: null } } }
      }
    },
    orderBy: { name: 'asc' }
  });

  const hiresByMonthRaw = await prisma.employmentHistory.findMany({
    where: { changeType: 'HIRE' },
    select: { effectiveDate: true }
  });

  const hiresByMonthMap = new Map<string, number>();
  hiresByMonthRaw.forEach((row) => {
    const key = `${row.effectiveDate.getFullYear()}-${String(row.effectiveDate.getMonth() + 1).padStart(2, '0')}`;
    hiresByMonthMap.set(key, (hiresByMonthMap.get(key) ?? 0) + 1);
  });

  const hiresByMonth = Array.from(hiresByMonthMap.entries())
    .map(([month, count]) => ({ month, count }))
    .sort((a, b) => a.month.localeCompare(b.month));

  return {
    summary: {
      employeesTotal,
      departmentsTotal,
      positionsTotal,
      onVacationTotal,
      newEmployeesTotal,
      atWorkNow,
      pendingLeaveRequests
    },
    employeesByDepartment: departmentStats.map((d) => ({
      department: d.name,
      count: d._count.employees
    })),
    hiresByMonth
  };
}
