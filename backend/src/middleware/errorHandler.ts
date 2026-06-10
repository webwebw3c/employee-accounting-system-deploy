import { Prisma } from '@prisma/client';
import { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';

const uniqueFieldMessages: Record<string, string> = {
  username: 'Пользователь с таким логином уже существует.',
  email: 'Такая электронная почта уже используется.',
  personnelNumber: 'Сотрудник с таким табельным номером уже существует.',
  iin: 'Сотрудник с таким ИИН уже существует.',
  userId: 'Выбранный пользователь уже связан с другой карточкой сотрудника.',
  token: 'Такая ссылка уже существует. Создайте новую ссылку еще раз.',
  code: 'Запись с таким кодом уже существует.',
  name: 'Запись с таким названием уже существует.'
};

function getUniqueConstraintMessage(meta: unknown) {
  const target = (meta as { target?: unknown })?.target;
  const fields = Array.isArray(target) ? target.map(String) : typeof target === 'string' ? [target] : [];
  const messages = fields.map((field) => uniqueFieldMessages[field]).filter(Boolean);

  if (messages.length > 0) {
    return messages.join(' ');
  }

  return 'Такая запись уже существует. Проверьте уникальные поля и попробуйте снова.';
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ZodError) {
    return res.status(400).json({ message: 'Проверьте правильность заполнения формы.', errors: err.flatten() });
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      return res.status(409).json({ message: getUniqueConstraintMessage(err.meta), meta: err.meta });
    }

    if (err.code === 'P2003') {
      return res.status(409).json({ message: 'Операция невозможна: у записи есть связанные данные.' });
    }

    if (err.code === 'P2025') {
      return res.status(404).json({ message: 'Запись не найдена.' });
    }
  }

  console.error('Unhandled error:', err);
  return res.status(500).json({ message: 'Внутренняя ошибка сервера. Попробуйте еще раз или обратитесь к администратору.' });
}
