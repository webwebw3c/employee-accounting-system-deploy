import { Add, Delete, Edit } from '@mui/icons-material';
import {
  Box,
  Button,
  CircularProgress,
  IconButton,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Tooltip,
  Typography
} from '@mui/material';
import { useCallback, useEffect, useState } from 'react';
import { departmentsApi } from '../api/endpoints';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { EmptyState } from '../components/common/EmptyState';
import { PageHeader } from '../components/common/PageHeader';
import { DepartmentFormModal } from '../components/forms/DepartmentFormModal';
import { useAuth } from '../hooks/useAuth';
import { useNotification } from '../hooks/useNotification';
import { Department, getEffectiveRole } from '../types';
import { getErrorMessage } from '../utils/format';

export function DepartmentsPage() {
  const [items, setItems] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [selected, setSelected] = useState<Department | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Department | null>(null);

  const { notify } = useNotification();
  const { user } = useAuth();
  const canEdit = ['ADMIN', 'DIRECTOR'].includes(getEffectiveRole(user?.role));
  const canDelete = user?.role === 'ADMIN';

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const data = await departmentsApi.list();
      setItems(data);
    } catch (e) {
      notify(getErrorMessage(e), 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSubmit = async (values: { name: string; code: string; description: string }) => {
    try {
      if (selected) {
        await departmentsApi.update(selected.id, values);
        notify('Отдел обновлен', 'success');
      } else {
        await departmentsApi.create(values);
        notify('Отдел создан', 'success');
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
      await departmentsApi.remove(deleteTarget.id);
      notify('Отдел удален', 'success');
      setDeleteTarget(null);
      fetchData();
    } catch (e) {
      notify(getErrorMessage(e), 'error');
    }
  };

  return (
    <Box className="fade-in">
      <PageHeader
        title="Отделы"
        subtitle="Организационная структура компании"
        action={
          canEdit ? (
            <Button variant="contained" startIcon={<Add />} onClick={() => setModalOpen(true)}>
              Добавить отдел
            </Button>
          ) : undefined
        }
      />

      {loading ? (
        <Box display="flex" justifyContent="center" py={8}>
          <CircularProgress />
        </Box>
      ) : items.length === 0 ? (
        <EmptyState title="Нет отделов" description="Создайте первый отдел, чтобы начать ведение структуры." />
      ) : (
        <Paper>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Код</TableCell>
                <TableCell>Название</TableCell>
                <TableCell>Описание</TableCell>
                <TableCell align="center">Сотрудники</TableCell>
                <TableCell align="right">Действия</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {items.map((item) => (
                <TableRow key={item.id} hover>
                  <TableCell>
                    <Typography fontWeight={700}>{item.code}</Typography>
                  </TableCell>
                  <TableCell>{item.name}</TableCell>
                  <TableCell>{item.description || '-'}</TableCell>
                  <TableCell align="center">{item._count?.employees ?? 0}</TableCell>
                  <TableCell align="right">
                    {canEdit ? (
                      <Tooltip title="Редактировать">
                        <IconButton
                          onClick={() => {
                            setSelected(item);
                            setModalOpen(true);
                          }}
                        >
                          <Edit fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    ) : null}
                    {canDelete ? (
                      <Tooltip title="Удалить">
                        <IconButton color="error" onClick={() => setDeleteTarget(item)}>
                          <Delete fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    ) : null}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Paper>
      )}

      <DepartmentFormModal
        open={modalOpen}
        initial={selected}
        onClose={() => {
          setModalOpen(false);
          setSelected(null);
        }}
        onSubmit={handleSubmit}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Удалить отдел?"
        description={`Отдел "${deleteTarget?.name ?? ''}" будет удален без возможности восстановления.`}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </Box>
  );
}


