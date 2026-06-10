import { Add, Delete, Edit, Visibility } from '@mui/icons-material';
import {
  Box,
  Button,
  CircularProgress,
  FormControl,
  Grid2 as Grid,
  IconButton,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Tooltip,
  Typography
} from '@mui/material';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { employeesApi, lookupApi, usersApi } from '../api/endpoints';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { EmptyState } from '../components/common/EmptyState';
import { PageHeader } from '../components/common/PageHeader';
import { EmployeeFormModal } from '../components/forms/EmployeeFormModal';
import { useAuth } from '../hooks/useAuth';
import { useNotification } from '../hooks/useNotification';
import { Department, Employee, EmployeeStatus, Position, Schedule, User, getEffectiveRole } from '../types';
import { formatDate, getErrorMessage } from '../utils/format';

export function EmployeesPage() {
  const navigate = useNavigate();
  const { notify } = useNotification();
  const { user } = useAuth();
  const canEdit = ['ADMIN', 'DIRECTOR'].includes(getEffectiveRole(user?.role));

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);

  const [search, setSearch] = useState('');
  const [departmentId, setDepartmentId] = useState<number | ''>('');
  const [positionId, setPositionId] = useState<number | ''>('');
  const [statusId, setStatusId] = useState<number | ''>('');

  const [departments, setDepartments] = useState<Department[]>([]);
  const [positions, setPositions] = useState<Position[]>([]);
  const [statuses, setStatuses] = useState<EmployeeStatus[]>([]);
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [assignableUsers, setAssignableUsers] = useState<Array<Pick<User, 'id' | 'fullName' | 'username'>>>([]);

  const [modalOpen, setModalOpen] = useState(false);
  const [selected, setSelected] = useState<Employee | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Employee | null>(null);

  const filterParams = useMemo(
    () => ({
      page: page + 1,
      pageSize,
      search,
      departmentId: departmentId || undefined,
      positionId: positionId || undefined,
      statusId: statusId || undefined,
      sortBy: 'createdAt',
      sortOrder: 'desc'
    }),
    [page, pageSize, search, departmentId, positionId, statusId]
  );

  const fetchLookups = useCallback(async () => {
    const [lookup, users] = await Promise.all([lookupApi.getOptions(), usersApi.list()]);
    setStatuses(lookup.statuses);
    setSchedules(lookup.schedules);
    setDepartments(lookup.departments);
    setPositions(lookup.positions);

    const employeeUsers = users
      .filter((item) => item.role.name === 'EMPLOYEE')
      .map((item) => ({ id: item.id, fullName: item.fullName, username: item.username }));
    setAssignableUsers(employeeUsers);
  }, []);

  const fetchEmployees = useCallback(async () => {
    try {
      setLoading(true);
      const response = await employeesApi.list(filterParams);
      setEmployees(response.items);
      setTotal(response.pagination.total);
    } catch (e) {
      notify(getErrorMessage(e), 'error');
    } finally {
      setLoading(false);
    }
  }, [filterParams, notify]);

  useEffect(() => {
    fetchLookups().catch((e) => notify(getErrorMessage(e), 'error'));
  }, [fetchLookups, notify]);

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);

  const handleSubmit = async (values: any) => {
    try {
      const payload = {
        ...values,
        userId: values.userId ? Number(values.userId) : undefined,
        managerUserId: undefined,
        scheduleId: values.scheduleId ? Number(values.scheduleId) : undefined
      };

      if (selected) {
        await employeesApi.update(selected.id, payload);
        notify('Карточка сотрудника обновлена', 'success');
      } else {
        await employeesApi.create(payload);
        notify('Сотрудник добавлен', 'success');
      }
      setModalOpen(false);
      setSelected(null);
      fetchEmployees();
    } catch (e) {
      notify(getErrorMessage(e), 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await employeesApi.remove(deleteTarget.id);
      notify('Сотрудник переведен в архив', 'success');
      setDeleteTarget(null);
      fetchEmployees();
    } catch (e) {
      notify(getErrorMessage(e), 'error');
    }
  };

  return (
    <Box className="fade-in">
      <PageHeader
        title="Сотрудники"
        subtitle="Единая база сотрудников с кадровой историей, привязкой пользователей и биометрией"
        action={
          canEdit ? (
            <Button variant="contained" startIcon={<Add />} onClick={() => setModalOpen(true)}>
              Добавить сотрудника
            </Button>
          ) : undefined
        }
      />

      <Paper sx={{ p: 2, mb: 2 }}>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 4 }}>
            <TextField fullWidth label="Поиск (ФИО, ИИН, табельный)" value={search} onChange={(e) => setSearch(e.target.value)} />
          </Grid>
          <Grid size={{ xs: 12, md: 3 }}>
            <FormControl fullWidth>
              <InputLabel>Отдел</InputLabel>
              <Select label="Отдел" value={departmentId} onChange={(e) => setDepartmentId(e.target.value as number | '')}>
                <MenuItem value="">Все отделы</MenuItem>
                {departments.map((department) => (
                  <MenuItem key={department.id} value={department.id}>
                    {department.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid size={{ xs: 12, md: 3 }}>
            <FormControl fullWidth>
              <InputLabel>Должность</InputLabel>
              <Select label="Должность" value={positionId} onChange={(e) => setPositionId(e.target.value as number | '')}>
                <MenuItem value="">Все должности</MenuItem>
                {positions.map((position) => (
                  <MenuItem key={position.id} value={position.id}>
                    {position.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid size={{ xs: 12, md: 2 }}>
            <FormControl fullWidth>
              <InputLabel>Статус</InputLabel>
              <Select label="Статус" value={statusId} onChange={(e) => setStatusId(e.target.value as number | '')}>
                <MenuItem value="">Все статусы</MenuItem>
                {statuses.map((status) => (
                  <MenuItem key={status.id} value={status.id}>
                    {status.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
        </Grid>
      </Paper>

      {loading ? (
        <Box display="flex" justifyContent="center" py={8}>
          <CircularProgress />
        </Box>
      ) : employees.length === 0 ? (
        <EmptyState title="Сотрудники не найдены" description="Измените фильтры или добавьте нового сотрудника." />
      ) : (
        <Paper>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Табельный</TableCell>
                <TableCell>ФИО</TableCell>
                <TableCell>Отдел</TableCell>
                <TableCell>Должность</TableCell>
                <TableCell>Пользователь</TableCell>
                <TableCell>Статус</TableCell>
                <TableCell>Дата приема</TableCell>
                <TableCell align="right">Действия</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {employees.map((employee) => (
                <TableRow key={employee.id} hover>
                  <TableCell>
                    <Typography fontWeight={700}>{employee.personnelNumber}</Typography>
                  </TableCell>
                  <TableCell>{`${employee.lastName} ${employee.firstName} ${employee.middleName ?? ''}`}</TableCell>
                  <TableCell>{employee.department?.name}</TableCell>
                  <TableCell>{employee.position?.name}</TableCell>
                  <TableCell>{employee.userAccount?.username || '-'}</TableCell>
                  <TableCell>{employee.status?.name}</TableCell>
                  <TableCell>{formatDate(employee.hireDate)}</TableCell>
                  <TableCell align="right">
                    <Stack direction="row" justifyContent="flex-end">
                      <Tooltip title="Карточка сотрудника">
                        <IconButton onClick={() => navigate(`/employees/${employee.id}`)}>
                          <Visibility fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      {canEdit ? (
                        <Tooltip title="Редактировать">
                          <IconButton
                            onClick={() => {
                              setSelected(employee);
                              setModalOpen(true);
                            }}
                          >
                            <Edit fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      ) : null}
                      {canEdit ? (
                        <Tooltip title="Архивировать">
                          <IconButton color="error" onClick={() => setDeleteTarget(employee)}>
                            <Delete fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      ) : null}
                    </Stack>
                  </TableCell>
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
            rowsPerPageOptions={[5, 10, 20, 50]}
          />
        </Paper>
      )}

      <EmployeeFormModal
        open={modalOpen}
        initial={selected}
        departments={departments}
        positions={positions}
        statuses={statuses}
        schedules={schedules}
        users={assignableUsers}
        onClose={() => {
          setModalOpen(false);
          setSelected(null);
        }}
        onSubmit={handleSubmit}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Архивировать сотрудника?"
        description={`Сотрудник ${deleteTarget?.lastName ?? ''} ${deleteTarget?.firstName ?? ''} будет переведен в архив.`}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </Box>
  );
}


