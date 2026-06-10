import { createContext, ReactNode, useContext, useMemo, useState } from 'react';

export type Language = 'ru' | 'kk' | 'en';

const LANGUAGE_KEY = 'ui_language';

const dictionaries: Record<Language, Record<string, string>> = {
  ru: {
    'app.subtitle': 'Автоматизированная система учета сотрудников',
    'nav.dashboard': 'Дашборд',
    'nav.employees': 'Сотрудники',
    'nav.myWorkspace': 'Личный кабинет',
    'nav.attendance': 'Посещаемость',
    'nav.leaveRequests': 'Заявки сотрудников',
    'nav.departments': 'Отделы',
    'nav.positions': 'Должности',
    'nav.vacations': 'Отпуска и отсутствия',
    'nav.reports': 'Отчеты',
    'nav.invitations': 'Приглашения',
    'nav.testing': 'Тестирование',
    'nav.audit': 'Журнал аудита',
    'nav.users': 'Пользователи',
    'common.role': 'Роль',
    'common.logout': 'Выход',
    'common.language': 'Язык',
    'notifications.title': 'Уведомления',
    'notifications.empty': 'Уведомлений нет',
    'notifications.markAll': 'Отметить все как прочитанные',
    'notifications.clear': 'Очистить уведомления',
    'notifications.cleared': 'Уведомления очищены',
    'login.subtitle': 'Вход в систему учета сотрудников организации',
    'login.username': 'Логин',
    'login.password': 'Пароль',
    'login.submit': 'Войти',
    'login.loading': 'Вход...',
    'audit.title': 'Журнал аудита',
    'audit.subtitle': 'Контроль действий пользователей в системе',
    'audit.clear': 'Очистить журнал',
    'audit.clearSuccess': 'Журнал очищен. Удалено записей',
    'audit.emptyTitle': 'Нет записей аудита',
    'audit.emptyDescription': 'Журнал будет автоматически заполняться при действиях пользователей.',
    'audit.confirmTitle': 'Очистить журнал аудита?',
    'audit.confirmDescription': 'Все записи журнала аудита будут удалены без возможности восстановления.',
    'roles.ADMIN': 'Администратор',
    'roles.DIRECTOR': 'Директор',
    'roles.EMPLOYEE': 'Сотрудник',
    'roles.HR': 'Директор',
    'roles.MANAGER': 'Директор',
    'roles.VIEWER': 'Директор'
  },
  kk: {
    'app.subtitle': 'Қызметкерлерді есепке алудың автоматтандырылған жүйесі',
    'nav.dashboard': 'Басқару панелі',
    'nav.employees': 'Қызметкерлер',
    'nav.myWorkspace': 'Жеке кабинет',
    'nav.attendance': 'Қатысу',
    'nav.leaveRequests': 'Өтініштер',
    'nav.departments': 'Бөлімдер',
    'nav.positions': 'Лауазымдар',
    'nav.vacations': 'Демалыстар',
    'nav.reports': 'Есептер',
    'nav.invitations': 'Шақырулар',
    'nav.testing': 'Тестілеу',
    'nav.audit': 'Аудит журналы',
    'nav.users': 'Пайдаланушылар',
    'common.role': 'Рөл',
    'common.logout': 'Шығу',
    'common.language': 'Тіл',
    'notifications.title': 'Хабарламалар',
    'notifications.empty': 'Хабарлама жоқ',
    'notifications.markAll': 'Барлығын оқылды деп белгілеу',
    'notifications.clear': 'Хабарламаларды тазарту',
    'notifications.cleared': 'Хабарламалар тазартылды',
    'login.subtitle': 'Ұйым қызметкерлерін есепке алу жүйесіне кіру',
    'login.username': 'Логин',
    'login.password': 'Құпиясөз',
    'login.submit': 'Кіру',
    'login.loading': 'Кіру...',
    'audit.title': 'Аудит журналы',
    'audit.subtitle': 'Жүйедегі пайдаланушы әрекеттерін бақылау',
    'audit.clear': 'Журналды тазарту',
    'audit.clearSuccess': 'Журнал тазартылды. Жойылған жазбалар',
    'audit.emptyTitle': 'Аудит жазбалары жоқ',
    'audit.emptyDescription': 'Журнал пайдаланушы әрекеттері кезінде автоматты түрде толтырылады.',
    'audit.confirmTitle': 'Аудит журналын тазарту?',
    'audit.confirmDescription': 'Аудит журналының барлық жазбалары қалпына келтірусіз жойылады.',
    'roles.ADMIN': 'Әкімші',
    'roles.DIRECTOR': 'Директор',
    'roles.EMPLOYEE': 'Қызметкер',
    'roles.HR': 'Директор',
    'roles.MANAGER': 'Директор',
    'roles.VIEWER': 'Директор'
  },
  en: {
    'app.subtitle': 'Automated employee accounting system',
    'nav.dashboard': 'Dashboard',
    'nav.employees': 'Employees',
    'nav.myWorkspace': 'My workspace',
    'nav.attendance': 'Attendance',
    'nav.leaveRequests': 'Employee requests',
    'nav.departments': 'Departments',
    'nav.positions': 'Positions',
    'nav.vacations': 'Leaves and absences',
    'nav.reports': 'Reports',
    'nav.invitations': 'Invitations',
    'nav.testing': 'Testing',
    'nav.audit': 'Audit log',
    'nav.users': 'Users',
    'common.role': 'Role',
    'common.logout': 'Sign out',
    'common.language': 'Language',
    'notifications.title': 'Notifications',
    'notifications.empty': 'No notifications',
    'notifications.markAll': 'Mark all as read',
    'notifications.clear': 'Clear notifications',
    'notifications.cleared': 'Notifications cleared',
    'login.subtitle': 'Sign in to the employee accounting system',
    'login.username': 'Username',
    'login.password': 'Password',
    'login.submit': 'Sign in',
    'login.loading': 'Signing in...',
    'audit.title': 'Audit log',
    'audit.subtitle': 'User activity monitoring in the system',
    'audit.clear': 'Clear log',
    'audit.clearSuccess': 'Audit log cleared. Deleted records',
    'audit.emptyTitle': 'No audit records',
    'audit.emptyDescription': 'The log is filled automatically when users perform actions.',
    'audit.confirmTitle': 'Clear audit log?',
    'audit.confirmDescription': 'All audit records will be permanently deleted.',
    'roles.ADMIN': 'Administrator',
    'roles.DIRECTOR': 'Director',
    'roles.EMPLOYEE': 'Employee',
    'roles.HR': 'Director',
    'roles.MANAGER': 'Director',
    'roles.VIEWER': 'Director'
  }
};

type I18nContextValue = {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (key: string) => string;
};

const I18nContext = createContext<I18nContextValue | undefined>(undefined);

function getInitialLanguage(): Language {
  const saved = localStorage.getItem(LANGUAGE_KEY);
  return saved === 'kk' || saved === 'en' || saved === 'ru' ? saved : 'ru';
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(getInitialLanguage);

  const value = useMemo<I18nContextValue>(() => {
    const setLanguage = (nextLanguage: Language) => {
      localStorage.setItem(LANGUAGE_KEY, nextLanguage);
      setLanguageState(nextLanguage);
    };

    return {
      language,
      setLanguage,
      t: (key: string) => dictionaries[language][key] ?? dictionaries.ru[key] ?? key
    };
  }, [language]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const context = useContext(I18nContext);
  if (!context) {
    throw new Error('useI18n must be used within LanguageProvider');
  }
  return context;
}
