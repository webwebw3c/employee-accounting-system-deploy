import { Apartment, Badge, EventBusy, PersonAddAlt1, Schedule, TaskAlt, WorkOutline } from '@mui/icons-material';
import { Box, Card, CardContent, CircularProgress, Grid2 as Grid, Paper, Typography } from '@mui/material';
import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { dashboardApi } from '../api/endpoints';
import { PageHeader } from '../components/common/PageHeader';
import { useNotification } from '../hooks/useNotification';
import { DashboardStats } from '../types';
import { getErrorMessage } from '../utils/format';

function StatCard({ title, value, icon }: { title: string; value: number; icon: React.ReactNode }) {
  return (
    <Card>
      <CardContent>
        <Box display="flex" alignItems="center" justifyContent="space-between" mb={1}>
          <Typography color="text.secondary">{title}</Typography>
          {icon}
        </Box>
        <Typography variant="h2">{value}</Typography>
      </CardContent>
    </Card>
  );
}

export function DashboardPage() {
  const [data, setData] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const { notify } = useNotification();

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const result = await dashboardApi.getStats();
        setData(result);
      } catch (e) {
        notify(getErrorMessage(e), 'error');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [notify]);

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" py={10}>
        <CircularProgress />
      </Box>
    );
  }

  if (!data) {
    return null;
  }

  return (
    <Box className="fade-in">
      <PageHeader title="Дашборд" subtitle="Оперативная аналитика по сотрудникам, присутствию и заявкам" />

      <Grid container spacing={2} mb={2}>
        <Grid size={{ xs: 12, sm: 6, lg: 2 }}>
          <StatCard title="Сотрудники" value={data.summary.employeesTotal} icon={<Badge color="primary" />} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 2 }}>
          <StatCard title="Отделы" value={data.summary.departmentsTotal} icon={<Apartment color="primary" />} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 2 }}>
          <StatCard title="Должности" value={data.summary.positionsTotal} icon={<WorkOutline color="primary" />} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 2 }}>
          <StatCard title="В отпуске" value={data.summary.onVacationTotal} icon={<EventBusy color="warning" />} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 2 }}>
          <StatCard title="Сейчас на работе" value={data.summary.atWorkNow} icon={<Schedule color="success" />} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 2 }}>
          <StatCard title="Заявки (ожидают)" value={data.summary.pendingLeaveRequests} icon={<TaskAlt color="error" />} />
        </Grid>
      </Grid>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 6 }}>
          <Paper sx={{ p: 2, height: 360 }}>
            <Typography variant="h4" mb={2}>
              Распределение по отделам
            </Typography>
            <ResponsiveContainer width="100%" height="85%">
              <BarChart data={data.employeesByDepartment}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="department" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Bar dataKey="count" name="Сотрудники" fill="#0E7490" radius={[10, 10, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, lg: 6 }}>
          <Paper sx={{ p: 2, height: 360 }}>
            <Typography variant="h4" mb={2}>
              Динамика найма
            </Typography>
            <ResponsiveContainer width="100%" height="85%">
              <BarChart data={data.hiresByMonth}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Bar dataKey="count" name="Принято" fill="#EA580C" radius={[10, 10, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
}
