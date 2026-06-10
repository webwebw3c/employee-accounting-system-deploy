import { CheckCircle, Close, TaskAlt } from '@mui/icons-material';
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography
} from '@mui/material';
import { useCallback, useEffect, useState } from 'react';
import { leaveRequestsApi } from '../api/endpoints';
import { EmptyState } from '../components/common/EmptyState';
import { PageHeader } from '../components/common/PageHeader';
import { useNotification } from '../hooks/useNotification';
import { LeaveRequest } from '../types';
import { formatDate, getErrorMessage } from '../utils/format';

export function LeaveRequestsPage() {
  const { notify } = useNotification();
  const [items, setItems] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<LeaveRequest | null>(null);
  const [comment, setComment] = useState('');

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const data = await leaveRequestsApi.pending();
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

  const review = async (decision: 'APPROVE' | 'REJECT') => {
    if (!selected) return;
    try {
      await leaveRequestsApi.review(selected.id, decision, comment);
      notify(decision === 'APPROVE' ? 'Заявка одобрена' : 'Заявка отклонена', 'success');
      setSelected(null);
      setComment('');
      fetchData();
    } catch (e) {
      notify(getErrorMessage(e), 'error');
    }
  };

  return (
    <Box className="fade-in">
      <PageHeader title="Согласование заявок" subtitle="Рассмотрение заявок сотрудников на отпуск и отсутствия" />

      {loading ? (
        <Box display="flex" justifyContent="center" py={8}>
          <CircularProgress />
        </Box>
      ) : items.length === 0 ? (
        <EmptyState title="Нет заявок на согласование" description="Все заявки обработаны." />
      ) : (
        <Paper>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Сотрудник</TableCell>
                <TableCell>Отдел</TableCell>
                <TableCell>Тип</TableCell>
                <TableCell>Период</TableCell>
                <TableCell>Причина</TableCell>
                <TableCell>Создана</TableCell>
                <TableCell align="right">Действия</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {items.map((item) => (
                <TableRow key={item.id} hover>
                  <TableCell>
                    <Typography fontWeight={700}>{`${item.employee?.lastName ?? ''} ${item.employee?.firstName ?? ''}`}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      {item.employee?.personnelNumber}
                    </Typography>
                  </TableCell>
                  <TableCell>{item.employee?.department?.name ?? '-'}</TableCell>
                  <TableCell>{item.absenceType?.name}</TableCell>
                  <TableCell>
                    {formatDate(item.startDate)} - {formatDate(item.endDate)}
                  </TableCell>
                  <TableCell>{item.reason || '-'}</TableCell>
                  <TableCell>{formatDate(item.requestedAt)}</TableCell>
                  <TableCell align="right">
                    <Stack direction="row" justifyContent="flex-end" spacing={1}>
                      <Button
                        variant="outlined"
                        color="success"
                        startIcon={<TaskAlt />}
                        onClick={() => {
                          setSelected(item);
                          setComment('');
                        }}
                      >
                        Рассмотреть
                      </Button>
                    </Stack>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Paper>
      )}

      <Dialog open={Boolean(selected)} onClose={() => setSelected(null)} fullWidth maxWidth="sm">
        <DialogTitle>Решение по заявке #{selected?.id}</DialogTitle>
        <DialogContent>
          <Typography mb={1.5}>
            {selected ? `${selected.employee?.lastName} ${selected.employee?.firstName} — ${selected.absenceType?.name}` : ''}
          </Typography>
          <TextField
            fullWidth
            multiline
            minRows={3}
            label="Комментарий директора"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSelected(null)}>Отмена</Button>
          <Button color="error" variant="outlined" startIcon={<Close />} onClick={() => review('REJECT')}>
            Отклонить
          </Button>
          <Button color="success" variant="contained" startIcon={<CheckCircle />} onClick={() => review('APPROVE')}>
            Одобрить
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

