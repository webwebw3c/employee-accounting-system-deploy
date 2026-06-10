import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TablePagination,
  TableRow
} from '@mui/material';
import { DeleteSweep } from '@mui/icons-material';
import { useCallback, useEffect, useState } from 'react';
import { auditApi } from '../api/endpoints';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { EmptyState } from '../components/common/EmptyState';
import { PageHeader } from '../components/common/PageHeader';
import { useAuth } from '../hooks/useAuth';
import { useNotification } from '../hooks/useNotification';
import { AuditLog } from '../types';
import { formatDate, getErrorMessage } from '../utils/format';

export function AuditLogsPage() {
  const [items, setItems] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [total, setTotal] = useState(0);
  const [clearOpen, setClearOpen] = useState(false);
  const [clearing, setClearing] = useState(false);
  const { notify } = useNotification();
  const { user } = useAuth();
  const canClear = user?.role === 'ADMIN';

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const data = await auditApi.list({ page: page + 1, pageSize });
      setItems(data.items);
      setTotal(data.pagination.total);
    } catch (e) {
      notify(getErrorMessage(e), 'error');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, notify]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleClear = async () => {
    try {
      setClearing(true);
      const result = await auditApi.clear();
      notify(`Журнал очищен. Удалено записей: ${result.deleted}`, 'success');
      setClearOpen(false);
      setPage(0);
      fetchData();
    } catch (e) {
      notify(getErrorMessage(e), 'error');
    } finally {
      setClearing(false);
    }
  };

  return (
    <Box className="fade-in">
      <PageHeader
        title="Журнал аудита"
        subtitle="Контроль действий пользователей в системе"
        action={
          canClear ? (
            <Button color="error" variant="outlined" startIcon={<DeleteSweep />} onClick={() => setClearOpen(true)} disabled={clearing}>
              Очистить журнал
            </Button>
          ) : undefined
        }
      />

      {loading ? (
        <Box display="flex" justifyContent="center" py={8}>
          <CircularProgress />
        </Box>
      ) : items.length === 0 ? (
        <EmptyState title="Нет записей аудита" description="Журнал будет автоматически заполняться при действиях пользователей." />
      ) : (
        <Paper>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Дата</TableCell>
                <TableCell>Пользователь</TableCell>
                <TableCell>Действие</TableCell>
                <TableCell>Сущность</TableCell>
                <TableCell>ID</TableCell>
                <TableCell>Описание</TableCell>
                <TableCell>IP</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {items.map((item) => (
                <TableRow key={item.id} hover>
                  <TableCell>{`${formatDate(item.createdAt)} ${new Date(item.createdAt).toLocaleTimeString('ru-RU')}`}</TableCell>
                  <TableCell>{item.user?.fullName || 'Система'}</TableCell>
                  <TableCell>
                    <Chip size="small" label={item.action} color="primary" variant="outlined" />
                  </TableCell>
                  <TableCell>{item.entity}</TableCell>
                  <TableCell>{item.entityId || '-'}</TableCell>
                  <TableCell>{item.details || '-'}</TableCell>
                  <TableCell>{item.ipAddress || '-'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <TablePagination
            component="div"
            count={total}
            page={page}
            onPageChange={(_e, value) => setPage(value)}
            rowsPerPage={pageSize}
            onRowsPerPageChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(0);
            }}
          />
        </Paper>
      )}

      <ConfirmDialog
        open={clearOpen}
        title="Очистить журнал аудита?"
        description="Все записи журнала аудита будут удалены без возможности восстановления."
        onClose={() => setClearOpen(false)}
        onConfirm={handleClear}
      />
    </Box>
  );
}
