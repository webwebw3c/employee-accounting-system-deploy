import { Box, Chip, CircularProgress, Paper, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material';
import { useCallback, useEffect, useState } from 'react';
import { attendanceApi } from '../api/endpoints';
import { EmptyState } from '../components/common/EmptyState';
import { PageHeader } from '../components/common/PageHeader';
import { useNotification } from '../hooks/useNotification';
import { AttendanceTodayItem } from '../types';
import { formatDate, getErrorMessage } from '../utils/format';

const stateColor: Record<AttendanceTodayItem['attendanceState'], 'default' | 'success' | 'warning' | 'error'> = {
  ABSENT: 'default',
  AT_WORK: 'success',
  LEFT: 'warning',
  REJECTED: 'error'
};

const stateLabel: Record<AttendanceTodayItem['attendanceState'], string> = {
  ABSENT: 'Не отмечен',
  AT_WORK: 'На работе',
  LEFT: 'Ушел',
  REJECTED: 'Отказ в верификации'
};

export function AttendancePage() {
  const { notify } = useNotification();
  const [items, setItems] = useState<AttendanceTodayItem[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const response = await attendanceApi.today();
      setItems(response);
    } catch (e) {
      notify(getErrorMessage(e), 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    fetchData();
    const timer = setInterval(fetchData, 15000);
    return () => clearInterval(timer);
  }, [fetchData]);

  return (
    <Box className="fade-in">
      <PageHeader title="Мониторинг присутствия" subtitle="Кто сейчас на работе, кто ушел и кто не прошел проверку" />

      {loading ? (
        <Box display="flex" justifyContent="center" py={8}>
          <CircularProgress />
        </Box>
      ) : items.length === 0 ? (
        <EmptyState title="Нет данных" description="Данные о посещаемости появятся после отметок сотрудников." />
      ) : (
        <Paper>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Сотрудник</TableCell>
                <TableCell>Табельный</TableCell>
                <TableCell>Отдел</TableCell>
                <TableCell>Должность</TableCell>
                <TableCell>Статус</TableCell>
                <TableCell>Вход</TableCell>
                <TableCell>Выход</TableCell>
                <TableCell>Face Score</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {items.map((item) => (
                <TableRow key={item.id} hover>
                  <TableCell>
                    <Typography fontWeight={700}>{item.fullName}</Typography>
                  </TableCell>
                  <TableCell>{item.personnelNumber}</TableCell>
                  <TableCell>{item.department}</TableCell>
                  <TableCell>{item.position}</TableCell>
                  <TableCell>
                    <Chip label={stateLabel[item.attendanceState]} color={stateColor[item.attendanceState]} size="small" />
                  </TableCell>
                  <TableCell>{item.lastRecord?.checkInAt ? new Date(item.lastRecord.checkInAt).toLocaleTimeString('ru-RU') : '-'}</TableCell>
                  <TableCell>{item.lastRecord?.checkOutAt ? new Date(item.lastRecord.checkOutAt).toLocaleTimeString('ru-RU') : '-'}</TableCell>
                  <TableCell>{typeof item.lastRecord?.verificationScore === 'number' ? item.lastRecord.verificationScore.toFixed(2) : '-'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Paper>
      )}
    </Box>
  );
}
