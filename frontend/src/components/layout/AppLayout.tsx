import {
  Apartment,
  Badge,
  Dashboard,
  EventBusy,
  Logout,
  ManageAccounts,
  Notifications,
  Person,
  Quiz,
  Schedule,
  Translate,
  WorkHistory,
  WorkOutline
} from '@mui/icons-material';
import {
  AppBar,
  Avatar,
  Badge as MuiBadge,
  Box,
  Divider,
  Drawer,
  FormControl,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Select,
  Toolbar,
  Tooltip,
  Typography
} from '@mui/material';
import { ReactNode, useEffect, useMemo, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { notificationsApi } from '../../api/endpoints';
import { Language, useI18n } from '../../i18n';
import { useAuth } from '../../hooks/useAuth';
import { useNotification } from '../../hooks/useNotification';
import { EffectiveRoleName, NotificationItem, getEffectiveRole } from '../../types';
import { formatDate, getErrorMessage } from '../../utils/format';

const drawerWidth = 274;

type MenuItemConfig = {
  labelKey: string;
  path: string;
  icon: ReactNode;
  roles?: EffectiveRoleName[];
};

const menuItems: MenuItemConfig[] = [
  { labelKey: 'nav.dashboard', path: '/dashboard', icon: <Dashboard />, roles: ['ADMIN', 'DIRECTOR'] },
  { labelKey: 'nav.employees', path: '/employees', icon: <Badge />, roles: ['ADMIN', 'DIRECTOR'] },
  { labelKey: 'nav.myWorkspace', path: '/my-workspace', icon: <Person />, roles: ['EMPLOYEE', 'DIRECTOR', 'ADMIN'] },
  { labelKey: 'nav.attendance', path: '/attendance', icon: <Schedule />, roles: ['ADMIN', 'DIRECTOR'] },
  { labelKey: 'nav.leaveRequests', path: '/leave-requests', icon: <EventBusy />, roles: ['ADMIN', 'DIRECTOR'] },
  { labelKey: 'nav.departments', path: '/departments', icon: <Apartment />, roles: ['ADMIN', 'DIRECTOR'] },
  { labelKey: 'nav.positions', path: '/positions', icon: <WorkOutline />, roles: ['ADMIN', 'DIRECTOR'] },
  { labelKey: 'nav.vacations', path: '/vacations', icon: <EventBusy />, roles: ['ADMIN', 'DIRECTOR'] },
  { labelKey: 'nav.reports', path: '/reports', icon: <WorkHistory />, roles: ['ADMIN', 'DIRECTOR'] },
  { labelKey: 'nav.testing', path: '/testing', icon: <Quiz />, roles: ['ADMIN', 'DIRECTOR'] },
  { labelKey: 'nav.audit', path: '/audit-logs', icon: <ManageAccounts />, roles: ['ADMIN', 'DIRECTOR'] },
  { labelKey: 'nav.users', path: '/users', icon: <ManageAccounts />, roles: ['ADMIN'] }
];

export function AppLayout() {
  const { user, logout } = useAuth();
  const { notify } = useNotification();
  const { language, setLanguage, t } = useI18n();
  const location = useLocation();

  const [notificationAnchor, setNotificationAnchor] = useState<null | HTMLElement>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const effectiveRole = getEffectiveRole(user?.role);

  const visibleMenuItems = useMemo(() => {
    if (!user) return [];
    return menuItems.filter((item) => !item.roles || item.roles.includes(effectiveRole));
  }, [effectiveRole, user]);

  const unreadCount = notifications.filter((item) => !item.isRead).length;

  const loadNotifications = async () => {
    try {
      const data = await notificationsApi.my();
      setNotifications(data.slice(0, 10));
    } catch (e) {
      notify(getErrorMessage(e), 'error');
    }
  };

  useEffect(() => {
    if (!user) return;
    loadNotifications();
    const timer = setInterval(loadNotifications, 20000);
    return () => clearInterval(timer);
  }, [user]);

  const markReadAndOpen = async (notification: NotificationItem) => {
    try {
      if (!notification.isRead) {
        await notificationsApi.read(notification.id);
      }
      await loadNotifications();
      setNotificationAnchor(null);
    } catch (e) {
      notify(getErrorMessage(e), 'error');
    }
  };

  const markAllRead = async () => {
    try {
      await notificationsApi.readAll();
      await loadNotifications();
    } catch (e) {
      notify(getErrorMessage(e), 'error');
    }
  };

  const clearNotifications = async () => {
    try {
      await notificationsApi.clear();
      setNotifications([]);
      setNotificationAnchor(null);
      notify(t('notifications.cleared'), 'success');
    } catch (e) {
      notify(getErrorMessage(e), 'error');
    }
  };

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      <AppBar
        position="fixed"
        color="inherit"
        elevation={0}
        sx={{
          width: `calc(100% - ${drawerWidth}px)`,
          ml: `${drawerWidth}px`,
          borderBottom: '1px solid #E2E8F0',
          backdropFilter: 'blur(8px)',
          backgroundColor: 'rgba(255,255,255,0.86)'
        }}
      >
        <Toolbar sx={{ display: 'flex', justifyContent: 'space-between' }}>
          <Box>
            <Typography variant="h4">HR Pro Ledger</Typography>
            <Typography variant="body2" color="text.secondary">
              {t('app.subtitle')}
            </Typography>
          </Box>

          <Box display="flex" alignItems="center" gap={1.5}>
            <FormControl size="small" sx={{ minWidth: 98 }}>
              <Select
                value={language}
                onChange={(event) => setLanguage(event.target.value as Language)}
                displayEmpty
                startAdornment={<Translate sx={{ mr: 0.75, color: 'text.secondary' }} fontSize="small" />}
              >
                <MenuItem value="ru">RU</MenuItem>
                <MenuItem value="kk">KZ</MenuItem>
                <MenuItem value="en">EN</MenuItem>
              </Select>
            </FormControl>

            <Tooltip title={t('notifications.title')}>
              <IconButton onClick={(event) => setNotificationAnchor(event.currentTarget)}>
                <MuiBadge badgeContent={unreadCount} color="error">
                  <Notifications />
                </MuiBadge>
              </IconButton>
            </Tooltip>

            <Menu
              open={Boolean(notificationAnchor)}
              anchorEl={notificationAnchor}
              onClose={() => setNotificationAnchor(null)}
              PaperProps={{ sx: { width: 380, maxHeight: 460 } }}
            >
              {notifications.length === 0 ? <MenuItem>{t('notifications.empty')}</MenuItem> : null}
              {notifications.map((item) => (
                <MenuItem key={item.id} onClick={() => markReadAndOpen(item)} sx={{ whiteSpace: 'normal', alignItems: 'flex-start' }}>
                  <Box>
                    <Typography fontWeight={item.isRead ? 500 : 700}>{item.title}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      {item.message}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {formatDate(item.createdAt)}
                    </Typography>
                  </Box>
                </MenuItem>
              ))}
              {notifications.length > 0 ? (
                <>
                  <Divider />
                  <MenuItem onClick={markAllRead}>{t('notifications.markAll')}</MenuItem>
                  <MenuItem onClick={clearNotifications} sx={{ color: 'error.main', fontWeight: 700 }}>
                    {t('notifications.clear')}
                  </MenuItem>
                </>
              ) : null}
            </Menu>

            <Avatar sx={{ bgcolor: 'primary.main' }}>{user?.fullName?.[0] ?? 'U'}</Avatar>
            <Box>
              <Typography fontWeight={700}>{user?.fullName}</Typography>
              <Typography variant="body2" color="text.secondary">
                {t('common.role')}: {t(`roles.${user?.role ?? 'EMPLOYEE'}`)}
              </Typography>
            </Box>
            <Tooltip title={t('common.logout')}>
              <IconButton onClick={logout}>
                <Logout />
              </IconButton>
            </Tooltip>
          </Box>
        </Toolbar>
      </AppBar>

      <Drawer
        variant="permanent"
        sx={{
          width: drawerWidth,
          flexShrink: 0,
          '& .MuiDrawer-paper': {
            width: drawerWidth,
            borderRight: '1px solid #E2E8F0',
            background: 'linear-gradient(180deg, #0F172A 0%, #1E293B 100%)',
            color: '#E2E8F0'
          }
        }}
      >
        <Toolbar>
          <Typography variant="h4" sx={{ fontWeight: 800, color: '#F8FAFC' }}>
            HR Panel
          </Typography>
        </Toolbar>
        <List sx={{ px: 1 }}>
          {visibleMenuItems.map((item) => {
            const selected = location.pathname === item.path || location.pathname.startsWith(`${item.path}/`);
            return (
              <ListItemButton
                key={item.path}
                component={Link}
                to={item.path}
                selected={selected}
                sx={{
                  borderRadius: 2,
                  mb: 0.5,
                  '&.Mui-selected': {
                    backgroundColor: 'rgba(20, 184, 166, 0.2)',
                    color: '#CCFBF1'
                  },
                  '&.Mui-selected:hover': {
                    backgroundColor: 'rgba(20, 184, 166, 0.3)'
                  }
                }}
              >
                <ListItemIcon sx={{ color: selected ? '#CCFBF1' : '#CBD5E1' }}>{item.icon}</ListItemIcon>
                <ListItemText primary={t(item.labelKey)} />
              </ListItemButton>
            );
          })}
        </List>
      </Drawer>

      <Box component="main" sx={{ flexGrow: 1, p: 3, mt: 10 }}>
        <Outlet />
      </Box>
    </Box>
  );
}
