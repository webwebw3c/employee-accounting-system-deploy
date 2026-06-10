import { ArrowBack } from '@mui/icons-material';
import {
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Divider,
  Grid2 as Grid,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography
} from '@mui/material';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { employeesApi } from '../api/endpoints';
import { PageHeader } from '../components/common/PageHeader';
import { Employee, EmploymentHistory, Vacation } from '../types';
import { formatDate, getErrorMessage } from '../utils/format';
import { useNotification } from '../hooks/useNotification';

type EmployeeProfileResponse = Employee & {
  histories: EmploymentHistory[];
  vacations: Vacation[];
};

export function EmployeeProfilePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { notify } = useNotification();

  const [employee, setEmployee] = useState<EmployeeProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const data = await employeesApi.getById(Number(id));
        setEmployee(data);
      } catch (e) {
        notify(getErrorMessage(e), 'error');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [id, notify]);

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" py={8}>
        <CircularProgress />
      </Box>
    );
  }

  if (!employee) {
    return null;
  }

  return (
    <Box className="fade-in">
      <PageHeader
        title="Карточка сотрудника"
        subtitle={`Табельный номер: ${employee.personnelNumber}`}
        action={
          <Button startIcon={<ArrowBack />} onClick={() => navigate('/employees')}>
            Назад к списку
          </Button>
        }
      />

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 4 }}>
          <Card>
            <CardContent>
              <Box display="flex" flexDirection="column" alignItems="center" gap={2}>
                <Avatar src={employee.photoUrl} sx={{ width: 112, height: 112, fontSize: 40 }}>
                  {employee.firstName[0]}
                </Avatar>
                <Box textAlign="center">
                  <Typography variant="h4">{`${employee.lastName} ${employee.firstName}`}</Typography>
                  <Typography color="text.secondary">{employee.position?.name}</Typography>
                </Box>
                <Chip label={employee.status?.name ?? 'Статус не задан'} color="primary" />
              </Box>
              <Divider sx={{ my: 2 }} />
              <Typography variant="body2" color="text.secondary">
                Отдел
              </Typography>
              <Typography mb={1.5}>{employee.department?.name ?? '-'}</Typography>
              <Typography variant="body2" color="text.secondary">
                Контакты
              </Typography>
              <Typography>{employee.phone || '-'}</Typography>
              <Typography mb={1.5}>{employee.email || '-'}</Typography>
              <Typography variant="body2" color="text.secondary">
                Адрес
              </Typography>
              <Typography>{employee.address || '-'}</Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, lg: 8 }}>
          <Paper sx={{ p: 2, mb: 2 }}>
            <Typography variant="h4" mb={1.5}>
              Основная информация
            </Typography>
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, md: 4 }}>
                <Typography color="text.secondary">Н</Typography>
                <Typography>{employee.iin || '-'}</Typography>
              </Grid>
              <Grid size={{ xs: 12, md: 4 }}>
                <Typography color="text.secondary">Дата рождения</Typography>
                <Typography>{formatDate(employee.birthDate)}</Typography>
              </Grid>
              <Grid size={{ xs: 12, md: 4 }}>
                <Typography color="text.secondary">Дата приема</Typography>
                <Typography>{formatDate(employee.hireDate)}</Typography>
              </Grid>
              <Grid size={{ xs: 12, md: 4 }}>
                <Typography color="text.secondary">Тип занятости</Typography>
                <Typography>{employee.employmentType}</Typography>
              </Grid>
              <Grid size={{ xs: 12, md: 4 }}>
                <Typography color="text.secondary">График</Typography>
                <Typography>{employee.schedule?.name ?? '-'}</Typography>
              </Grid>
              <Grid size={{ xs: 12, md: 4 }}>
                <Typography color="text.secondary">Стаж</Typography>
                <Typography>{employee.workExperienceY} лет</Typography>
              </Grid>
              <Grid size={12}>
                <Typography color="text.secondary">Примечание</Typography>
                <Typography>{employee.note || '-'}</Typography>
              </Grid>
            </Grid>
          </Paper>

          <Paper sx={{ p: 2, mb: 2 }}>
            <Typography variant="h4" mb={1.5}>
              стория кадровых изменений
            </Typography>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Дата</TableCell>
                  <TableCell>Тип</TableCell>
                  <TableCell>зменение</TableCell>
                  <TableCell>Комментарий</TableCell>
                  <TableCell>Кем</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {employee.histories.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5}>стория изменений отсутствует</TableCell>
                  </TableRow>
                ) : (
                  employee.histories.map((history) => (
                    <TableRow key={history.id} hover>
                      <TableCell>{formatDate(history.effectiveDate)}</TableCell>
                      <TableCell>{history.changeType}</TableCell>
                      <TableCell>
                        {history.fromDepartment?.name ?? '-'} / {history.fromPosition?.name ?? '-'} → {history.toDepartment?.name ?? '-'} / {history.toPosition?.name ?? '-'}
                      </TableCell>
                      <TableCell>{history.comment || '-'}</TableCell>
                      <TableCell>{history.changedBy.fullName}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </Paper>

          <Paper sx={{ p: 2 }}>
            <Typography variant="h4" mb={1.5}>
              Отпуска и отсутствия
            </Typography>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Тип</TableCell>
                  <TableCell>Период</TableCell>
                  <TableCell>Причина</TableCell>
                  <TableCell>Согласовал</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {employee.vacations.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4}>Записи отсутствуют</TableCell>
                  </TableRow>
                ) : (
                  employee.vacations.map((vacation) => (
                    <TableRow key={vacation.id} hover>
                      <TableCell>{vacation.absenceType?.name}</TableCell>
                      <TableCell>
                        {formatDate(vacation.startDate)} - {formatDate(vacation.endDate)}
                      </TableCell>
                      <TableCell>{vacation.reason || '-'}</TableCell>
                      <TableCell>{vacation.approvedBy?.fullName || '-'}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
}
