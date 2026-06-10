import { Download } from '@mui/icons-material';
import {
  Box,
  Button,
  CircularProgress,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Tabs,
  Tab,
  Typography
} from '@mui/material';
import { useEffect, useMemo, useState } from 'react';
import { apiClient } from '../api/client';
import { reportsApi } from '../api/endpoints';
import { EmptyState } from '../components/common/EmptyState';
import { PageHeader } from '../components/common/PageHeader';
import { useNotification } from '../hooks/useNotification';
import { getErrorMessage } from '../utils/format';

type ReportType = 'employees-by-department' | 'dismissed' | 'active-vacations';

const reportTabs: Array<{ label: string; value: ReportType }> = [
  { label: 'По отделам', value: 'employees-by-department' },
  { label: 'Уволенные', value: 'dismissed' },
  { label: 'Текущие отсутствия', value: 'active-vacations' }
];

export function ReportsPage() {
  const [type, setType] = useState<ReportType>('employees-by-department');
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);
  const { notify } = useNotification();

  const columns = useMemo(() => (rows[0] ? Object.keys(rows[0]) : []), [rows]);

  useEffect(() => {
    const fetchReport = async () => {
      try {
        setLoading(true);
        if (type === 'employees-by-department') {
          setRows(await reportsApi.employeesByDepartment());
        }
        if (type === 'dismissed') {
          setRows(await reportsApi.dismissed());
        }
        if (type === 'active-vacations') {
          setRows(await reportsApi.activeVacations());
        }
      } catch (e) {
        notify(getErrorMessage(e), 'error');
      } finally {
        setLoading(false);
      }
    };

    fetchReport();
  }, [type, notify]);

  const handleExport = async () => {
    try {
      const response = await apiClient.get(`/reports/export/${type}`, {
        responseType: 'blob'
      });

      const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${type}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      notify('Экспорт CSV выполнен', 'success');
    } catch (e) {
      notify(getErrorMessage(e), 'error');
    }
  };

  return (
    <Box className="fade-in">
      <PageHeader
        title="Отчеты"
        subtitle="Аналитические выборки и экспорт кадровых данных"
        action={
          <Button variant="contained" startIcon={<Download />} onClick={handleExport}>
            Экспорт CSV
          </Button>
        }
      />

      <Paper sx={{ mb: 2 }}>
        <Tabs value={type} onChange={(_, value) => setType(value)}>
          {reportTabs.map((tab) => (
            <Tab key={tab.value} label={tab.label} value={tab.value} />
          ))}
        </Tabs>
      </Paper>

      <Paper sx={{ p: 2 }}>
        {loading ? (
          <Box display="flex" justifyContent="center" py={8}>
            <CircularProgress />
          </Box>
        ) : rows.length === 0 ? (
          <EmptyState title="Нет данных для отчета" description="Выберите другой тип отчета или обновите данные в системе." />
        ) : (
          <Stack spacing={1}>
            <Typography variant="body2" color="text.secondary">
              Записей: {rows.length}
            </Typography>
            <Table size="small">
              <TableHead>
                <TableRow>
                  {columns.map((column) => (
                    <TableCell key={column}>{column}</TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {rows.map((row, index) => (
                  <TableRow key={index} hover>
                    {columns.map((column) => (
                      <TableCell key={`${column}-${index}`}>{String(row[column] ?? '-')}</TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Stack>
        )}
      </Paper>
    </Box>
  );
}
