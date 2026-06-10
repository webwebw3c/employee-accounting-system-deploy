import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  await prisma.notification.deleteMany();
  await prisma.invitation.deleteMany();
  await prisma.attendanceRecord.deleteMany();
  await prisma.leaveRequest.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.vacation.deleteMany();
  await prisma.employmentHistory.deleteMany();
  await prisma.employee.deleteMany();
  await prisma.user.deleteMany();
  await prisma.role.deleteMany();
  await prisma.position.deleteMany();
  await prisma.department.deleteMany();
  await prisma.employeeStatus.deleteMany();
  await prisma.absenceType.deleteMany();
  await prisma.schedule.deleteMany();

  const [adminRole, directorRole] = await Promise.all([
    prisma.role.create({ data: { name: 'ADMIN', description: 'Полный доступ к системе' } }),
    prisma.role.create({ data: { name: 'DIRECTOR', description: 'Контроль сотрудников, отчетов и заявок' } }),
    prisma.role.create({ data: { name: 'EMPLOYEE', description: 'Личный кабинет сотрудника' } })
  ]);

  const passwordHash = await bcrypt.hash('Password123!', 10);

  const admin = await prisma.user.create({
    data: {
      fullName: 'Системный Администратор',
      username: 'admin',
      email: 'admin@hr.local',
      passwordHash,
      roleId: adminRole.id
    }
  });

  await prisma.user.create({
    data: {
      fullName: 'Директор организации',
      username: 'director',
      email: 'director@hr.local',
      passwordHash,
      roleId: directorRole.id
    }
  });

  await Promise.all([
    prisma.department.create({ data: { name: 'IT-отдел', code: 'IT', description: 'Разработка и сопровождение систем' } }),
    prisma.department.create({ data: { name: 'Отдел кадров', code: 'HR', description: 'Кадровый документооборот и учет' } }),
    prisma.department.create({ data: { name: 'Финансовый отдел', code: 'FIN', description: 'Бюджет и расчет заработной платы' } }),
    prisma.department.create({ data: { name: 'Отдел продаж', code: 'SAL', description: 'Продажи и сопровождение клиентов' } })
  ]);

  await Promise.all([
    prisma.position.create({ data: { name: 'Backend Developer', grade: 'Middle', description: 'Разработка серверных сервисов' } }),
    prisma.position.create({ data: { name: 'HR Manager', grade: 'Senior', description: 'Управление кадровыми процессами' } }),
    prisma.position.create({ data: { name: 'Accountant', grade: 'Middle', description: 'Финансовый учет и отчетность' } }),
    prisma.position.create({ data: { name: 'Sales Manager', grade: 'Middle', description: 'Работа с клиентами и план продаж' } }),
    prisma.position.create({ data: { name: 'Team Lead', grade: 'Senior', description: 'Руководство командой разработки' } })
  ]);

  await Promise.all([
    prisma.employeeStatus.create({ data: { name: 'Работает', description: 'Сотрудник активен' } }),
    prisma.employeeStatus.create({ data: { name: 'В отпуске', description: 'Сотрудник временно отсутствует' } }),
    prisma.employeeStatus.create({ data: { name: 'Уволен', description: 'Сотрудник завершил работу в компании' } }),
    prisma.employeeStatus.create({ data: { name: 'На больничном', description: 'Временная нетрудоспособность' } })
  ]);

  await Promise.all([
    prisma.schedule.create({ data: { name: '5/2 офис', weeklyHours: 40, description: 'Пн-Пт 09:00-18:00' } }),
    prisma.schedule.create({ data: { name: 'Гибридный график', weeklyHours: 40, description: '3 дня офис / 2 дня удаленно' } })
  ]);

  await Promise.all([
    prisma.absenceType.create({ data: { name: 'Ежегодный отпуск', code: 'VAC', description: 'Плановый оплачиваемый отпуск' } }),
    prisma.absenceType.create({ data: { name: 'Больничный', code: 'SICK', description: 'Отсутствие по болезни' } }),
    prisma.absenceType.create({ data: { name: 'Командировка', code: 'TRIP', description: 'Служебная поездка' } })
  ]);

  await prisma.auditLog.create({
    data: {
      userId: admin.id,
      action: 'SEED',
      entity: 'SYSTEM',
      entityId: 'initial-seed',
      details: 'База инициализирована без демо-сотрудников',
      ipAddress: '127.0.0.1'
    }
  });

  console.log('Seed completed successfully.');
}

main()
  .catch((error) => {
    console.error('Seed error:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
