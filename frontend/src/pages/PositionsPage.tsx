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
import { positionsApi } from '../api/endpoints';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { EmptyState } from '../components/common/EmptyState';
import { PageHeader } from '../components/common/PageHeader';
import { PositionFormModal } from '../components/forms/PositionFormModal';
import { useAuth } from '../hooks/useAuth';
import { useNotification } from '../hooks/useNotification';
import { Position, getEffectiveRole } from '../types';
import { getErrorMessage } from '../utils/format';

export function PositionsPage() {
  const [items, setItems] = useState<Position[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [selected, setSelected] = useState<Position | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Position | null>(null);

  const { notify } = useNotification();
  const { user } = useAuth();
  const canEdit = ['ADMIN', 'DIRECTOR'].includes(getEffectiveRole(user?.role));
  const canDelete = user?.role === 'ADMIN';

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const data = await positionsApi.list();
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

  const handleSubmit = async (values: { name: string; grade: string; description: string }) => {
    try {
      if (selected) {
        await positionsApi.update(selected.id, values);
        notify('Должность обновлена', 'success');
      } else {
        await positionsApi.create(values);
        notify('Должность создана', 'success');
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
      await positionsApi.remove(deleteTarget.id);
      notify('Должность удалена', 'success');
      setDeleteTarget(null);
      fetchData();
    } catch (e) {
      notify(getErrorMessage(e), 'error');
    }
  };

  return (
    <Box className="fade-in">
      <PageHeader
        title="Должности"
        subtitle="Справочник штатных позиций"
        action={
          canEdit ? (
            <Button variant="contained" startIcon={<Add />} onClick={() => setModalOpen(true)}>
              Добавить должность
            </Button>
          ) : undefined
        }
      />

      {loading ? (
        <Box display="flex" justifyContent="center" py={8}>
          <CircularProgress />
        </Box>
      ) : items.length === 0 ? (
        <EmptyState title="Нет должностей" description="Создайте первую должность для распределения сотрудников." />
      ) : (
        <Paper>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Должность</TableCell>
                <TableCell>Грейд</TableCell>
                <TableCell>Описание</TableCell>
                <TableCell align="center">Сотрудники</TableCell>
                <TableCell align="right">Действия</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {items.map((item) => (
                <TableRow key={item.id} hover>
                  <TableCell>
                    <Typography fontWeight={700}>{item.name}</Typography>
                  </TableCell>
                  <TableCell>{item.grade || '-'}</TableCell>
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

      <PositionFormModal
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
        title="Удалить должность?"
        description={`Должность "${deleteTarget?.name ?? ''}" будет удалена без возможности восстановления.`}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </Box>
  );
}


