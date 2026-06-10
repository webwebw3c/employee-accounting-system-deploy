export function formatDate(value?: string | null) {
  if (!value) return '-';
  return new Date(value).toLocaleDateString('ru-RU');
}

const serverMessageTranslations: Record<string, string> = {
  'Validation error': 'Проверьте правильность заполнения формы.',
  'Unique constraint violation': 'Такая запись уже существует. Проверьте уникальные поля.',
  'Operation blocked: record has related data': 'Операция невозможна: у записи есть связанные данные.',
  'Record not found': 'Запись не найдена.',
  'Internal server error': 'Внутренняя ошибка сервера. Попробуйте еще раз.',
  'Authorization token is required': 'Необходимо войти в систему.',
  'User not found': 'Пользователь не найден.',
  'User not found or inactive': 'Пользователь не найден или отключен.',
  'Employee card not found': 'Карточка сотрудника не найдена.',
  'Employee card not found for current user': 'Для текущего пользователя не найдена карточка сотрудника.',
  'Notification not found': 'Уведомление не найдено.',
  'Invitation not found': 'Приглашение не найдено.',
  'Invitation expired': 'Срок действия приглашения истек.',
  'Test link is not active or has expired': 'Ссылка тестирования неактивна или срок действия истек.',
  'Questions for selected category were not found': 'Вопросы для выбранного направления не найдены.',
  'Test link not found': 'Ссылка тестирования не найдена.',
  'categoryId is required': 'Выберите направление тестирования.'
};

export function getErrorMessage(error: unknown): string {
  if (typeof error === 'object' && error !== null) {
    const maybe = error as {
      response?: {
        data?: {
          message?: string;
          errors?: {
            fieldErrors?: Record<string, string[]>;
            formErrors?: string[];
          };
          meta?: {
            target?: string[] | string;
          };
        };
      };
    };

    const fieldErrors = maybe.response?.data?.errors?.fieldErrors;
    if (fieldErrors) {
      const firstFieldError = Object.values(fieldErrors).flat().find(Boolean);
      if (firstFieldError) return firstFieldError;
    }

    const formError = maybe.response?.data?.errors?.formErrors?.find(Boolean);
    if (formError) return formError;

    const message = maybe.response?.data?.message;
    if (message) {
      return serverMessageTranslations[message] ?? message;
    }
  }

  return 'Произошла ошибка. Попробуйте снова.';
}
