import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import testSeedData from './testSeedData.json';

const prisma = new PrismaClient();

async function main() {
  const roles = await Promise.all(
    [
      ['ADMIN', 'Полный доступ к системе'],
      ['DIRECTOR', 'Контроль сотрудников, отчетов и заявок'],
      ['EMPLOYEE', 'Личный кабинет сотрудника']
    ].map(([name, description]) =>
      prisma.role.upsert({
        where: { name },
        update: { description },
        create: { name, description }
      })
    )
  );
  const roleByName = new Map(roles.map((role) => [role.name, role]));

  const passwordHash = await bcrypt.hash('Password123!', 10);
  const admin = await prisma.user.upsert({
    where: { username: 'admin' },
    update: {},
    create: {
      fullName: 'Системный Администратор',
      username: 'admin',
      email: 'admin@hr.local',
      passwordHash,
      roleId: roleByName.get('ADMIN')!.id
    }
  });
  await prisma.user.upsert({
    where: { username: 'director' },
    update: {},
    create: {
      fullName: 'Директор организации',
      username: 'director',
      email: 'director@hr.local',
      passwordHash,
      roleId: roleByName.get('DIRECTOR')!.id
    }
  });

  await Promise.all(
    [
      ['IT-отдел', 'IT', 'Разработка и сопровождение систем'],
      ['Отдел кадров', 'HR', 'Кадровый документооборот и учет'],
      ['Финансовый отдел', 'FIN', 'Бюджет и расчет заработной платы'],
      ['Отдел продаж', 'SAL', 'Продажи и сопровождение клиентов']
    ].map(([name, code, description]) =>
      prisma.department.upsert({
        where: { code },
        update: { name, description },
        create: { name, code, description }
      })
    )
  );

  await Promise.all(
    [
      ['Backend Developer', 'Middle', 'Разработка серверных сервисов'],
      ['HR Manager', 'Senior', 'Управление кадровыми процессами'],
      ['Accountant', 'Middle', 'Финансовый учет и отчетность'],
      ['Sales Manager', 'Middle', 'Работа с клиентами и план продаж'],
      ['Team Lead', 'Senior', 'Руководство командой разработки']
    ].map(([name, grade, description]) =>
      prisma.position.upsert({
        where: { name_grade: { name, grade } },
        update: { description },
        create: { name, grade, description }
      })
    )
  );

  await Promise.all(
    [
      ['Работает', 'Сотрудник активен'],
      ['В отпуске', 'Сотрудник временно отсутствует'],
      ['Уволен', 'Сотрудник завершил работу в компании'],
      ['На больничном', 'Временная нетрудоспособность']
    ].map(([name, description]) =>
      prisma.employeeStatus.upsert({
        where: { name },
        update: { description },
        create: { name, description }
      })
    )
  );

  await Promise.all(
    [
      ['5/2 офис', 40, 'Пн-Пт 09:00-18:00'],
      ['Гибридный график', 40, '3 дня офис / 2 дня удаленно']
    ].map(([name, weeklyHours, description]) =>
      prisma.schedule.upsert({
        where: { name: String(name) },
        update: { weeklyHours: Number(weeklyHours), description: String(description) },
        create: { name: String(name), weeklyHours: Number(weeklyHours), description: String(description) }
      })
    )
  );

  await Promise.all(
    [
      ['Ежегодный отпуск', 'VAC', 'Плановый оплачиваемый отпуск'],
      ['Больничный', 'SICK', 'Отсутствие по болезни'],
      ['Командировка', 'TRIP', 'Служебная поездка']
    ].map(([name, code, description]) =>
      prisma.absenceType.upsert({
        where: { code },
        update: { name, description },
        create: { name, code, description }
      })
    )
  );

  for (const categoryData of testSeedData.categories) {
    const category = await prisma.testCategory.upsert({
      where: { code: categoryData.code },
      update: {
        name: categoryData.name,
        description: categoryData.description,
        positionTitle: categoryData.positionTitle
      },
      create: categoryData
    });

    const existingQuestions = await prisma.testQuestion.count({ where: { categoryId: category.id } });
    if (existingQuestions === 0) {
      const questions = testSeedData.questions
        .filter((question) => question.categoryCode === category.code)
        .map(({ categoryCode: _categoryCode, isActive, ...question }) => ({
          ...question,
          categoryId: category.id,
          isActive: Boolean(isActive)
        }));
      await prisma.testQuestion.createMany({ data: questions });
    }
  }

  const seedLog = await prisma.auditLog.findFirst({
    where: { action: 'SEED', entity: 'SYSTEM', entityId: 'initial-seed' }
  });
  if (!seedLog) {
    await prisma.auditLog.create({
      data: {
        userId: admin.id,
        action: 'SEED',
        entity: 'SYSTEM',
        entityId: 'initial-seed',
        details: 'База инициализирована',
        ipAddress: '127.0.0.1'
      }
    });
  }

  console.log('Seed completed without deleting existing data.');
}

main()
  .catch((error) => {
    console.error('Seed error:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
