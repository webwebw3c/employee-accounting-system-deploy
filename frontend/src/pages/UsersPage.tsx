import { Add, Delete, Edit } from '@mui/icons-material';
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  IconButton,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Tooltip
} from '@mui/material';
import { useCallback, useEffect, useState } from 'react';
import { usersApi } from '../api/endpoints';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { EmptyState } from '../components/common/EmptyState';
import { PageHeader } from '../components/common/PageHeader';
import { UserFormModal } from '../components/forms/UserFormModal';
import { useNotification } from '../hooks/useNotification';
import { Role, User } from '../types';
import { getErrorMessage } from '../utils/format';

export function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [selected, setSelected] = useState<User | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);

  const { notify } = useNotification();

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [usersRes, rolesRes] = await Promise.all([usersApi.list(), usersApi.roles()]);
      setUsers(usersRes);
      setRoles(rolesRes);
    } catch (e) {
      notify(getErrorMessage(e), 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSubmit = async (values: Record<string, unknown>) => {
    try {
      const payload: Record<string, unknown> = { ...values };

      if (typeof payload.roleId === 'string') {
        payload.roleId = Number(payload.roleId);
      }

      if (!payload.password || String(payload.password).trim() === '') {
        delete payload.password;
      }

      if (selected) {
        await usersApi.update(selected.id, payload);
        notify('Пользователь обновлен', 'success');
      } else {
        await usersApi.create(payload);
        notify('Пользователь создан', 'success');
      }
      setModalOpen(false);
      setSelected(null);
      fetchData();
    } catch (e) {
      notify(getErrorMessage(e), 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await usersApi.remove(deleteTarget.id);
      notify('Пользователь удален', 'success');
      setDeleteTarget(null);
      fetchData();
    } catch (e) {
      notify(getErrorMessage(e), 'error');
    }
  };

  return (
    <Box className="fade-in">
      <PageHeader
        title="Пользователи и роли"
        subtitle="Управление доступом к системе"
        action={
          <Button variant="contained" startIcon={<Add />} onClick={() => setModalOpen(true)}>
            Добавить пользователя
          </Button>
        }
      />

      {loading ? (
        <Box display="flex" justifyContent="center" py={8}>
          <CircularProgress />
        </Box>
      ) : users.length === 0 ? (
        <EmptyState title="Нет пользователей" description="Создайте учетную запись для работы в системе." />
      ) : (
        <Paper>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>ФО</TableCell>
                <TableCell>Логин</TableCell>
                <TableCell>Email</TableCell>
                <TableCell>Роль</TableCell>
                <TableCell>Статус</TableCell>
                <TableCell align="right">Действия</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {users.map((user) => (
                <TableRow key={user.id} hover>
                  <TableCell>{user.fullName}</TableCell>
                  <TableCell>{user.username}</TableCell>
                  <TableCell>{user.email}</TableCell>
                  <TableCell>
                    <Chip size="small" label={user.role.name} color="primary" />
                  </TableCell>
                  <TableCell>
                    <Chip size="small" label={user.isActive ? 'Активен' : 'Отключен'} color={user.isActive ? 'success' : 'default'} />
                  </TableCell>
                  <TableCell align="right">
                    <Stack direction="row" justifyContent="flex-end">
                      <Tooltip title="Редактировать">
                        <IconButton
                          onClick={() => {
                            setSelected(user);
                            setModalOpen(true);
                          }}
                        >
                          <Edit fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Удалить">
                        <IconButton color="error" onClick={() => setDeleteTarget(user)}>
                          <Delete fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </Stack>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Paper>
      )}

      <UserFormModal
        open={modalOpen}
        initial={selected}
        roles={roles}
        onClose={() => {
          setModalOpen(false);
          setSelected(null);
        }}
        onSubmit={handleSubmit}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Удалить пользователя?"
        description={`Пользователь ${deleteTarget?.fullName ?? ''} будет удален.`}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </Box>
  );
}
