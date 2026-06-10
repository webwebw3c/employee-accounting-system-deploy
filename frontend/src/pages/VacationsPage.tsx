import { Add, Delete, Edit } from '@mui/icons-material';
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Tooltip
} from '@mui/material';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { employeesApi, lookupApi, vacationsApi } from '../api/endpoints';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { EmptyState } from '../components/common/EmptyState';
import { PageHeader } from '../components/common/PageHeader';
import { VacationFormModal } from '../components/forms/VacationFormModal';
import { useAuth } from '../hooks/useAuth';
import { useNotification } from '../hooks/useNotification';
import { AbsenceType, Employee, Vacation, getEffectiveRole } from '../types';
import { formatDate, getErrorMessage } from '../utils/format';

export function VacationsPage() {
  const { user } = useAuth();
  const { notify } = useNotification();
  const canEdit = ['ADMIN', 'DIRECTOR'].includes(getEffectiveRole(user?.role));

  const [items, setItems] = useState<Vacation[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [absenceTypes, setAbsenceTypes] = useState<AbsenceType[]>([]);

  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);

  const [search, setSearch] = useState('');
  const [employeeId, setEmployeeId] = useState<number | ''>('');
  const [absenceTypeId, setAbsenceTypeId] = useState<number | ''>('');

  const [modalOpen, setModalOpen] = useState(false);
  const [selected, setSelected] = useState<Vacation | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Vacation | null>(null);

  const params = useMemo(
    () => ({
      page: page + 1,
      pageSize,
      search,
      employeeId: employeeId || undefined,
      absenceTypeId: absenceTypeId || undefined
    }),
    [page, pageSize, search, employeeId, absenceTypeId]
  );

  const fetchLookups = useCallback(async () => {
    const [employeesResp, lookup] = await Promise.all([
      employeesApi.list({ page: 1, pageSize: 1000 }),
      lookupApi.getOptions()
    ]);

    setEmployees(employeesResp.items);
    setAbsenceTypes(lookup.absenceTypes);
  }, []);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const response = await vacationsApi.list(params);
      setItems(response.items);
      setTotal(response.pagination.total);
    } catch (e) {
      notify(getErrorMessage(e), 'error');
    } finally {
      setLoading(false);
    }
  }, [params, notify]);

  useEffect(() => {
    fetchLookups().catch((e) => notify(getErrorMessage(e), 'error'));
  }, [fetchLookups, notify]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSubmit = async (values: any) => {
    try {
      if (selected) {
        await vacationsApi.update(selected.id, values);
        notify('Запись отсутствия обновлена', 'success');
      } else {
        await vacationsApi.create(values);
        notify('Запись отсутствия добавлена', 'success');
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
      await vacationsApi.remove(deleteTarget.id);
      notify('Запись удалена', 'success');
      setDeleteTarget(null);
      fetchData();
    } catch (e) {
      notify(getErrorMessage(e), 'error');
    }
  };

  return (
    <Box className="fade-in">
      <PageHeader
        title="Отпуска и отсутствия"
        subtitle="Контроль периодов отсутствия и пересечений дат"
        action={
          canEdit ? (
            <Button variant="contained" startIcon={<Add />} onClick={() => setModalOpen(true)}>
              Добавить запись
            </Button>
          ) : undefined
        }
      />

      <Paper sx={{ p: 2, mb: 2 }}>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 4 }}>
            <TextField fullWidth label="Поиск" value={search} onChange={(e) => setSearch(e.target.value)} />
          </Grid>
          <Grid size={{ xs: 12, md: 4 }}>
            <FormControl fullWidth>
              <InputLabel>Сотрудник</InputLabel>
              <Select label="Сотрудник" value={employeeId} onChange={(e) => setEmployeeId(e.target.value as number | '')}>
                <MenuItem value="">Все сотрудники</MenuItem>
                {employees.map((employee) => (
                  <MenuItem key={employee.id} value={employee.id}>
                    {employee.lastName} {employee.firstName} ({employee.personnelNumber})
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid size={{ xs: 12, md: 4 }}>
            <FormControl fullWidth>
              <InputLabel>Тип отсутствия</InputLabel>
              <Select label="Тип отсутствия" value={absenceTypeId} onChange={(e) => setAbsenceTypeId(e.target.value as number | '')}>
                <MenuItem value="">Все типы</MenuItem>
                {absenceTypes.map((absenceType) => (
                  <MenuItem key={absenceType.id} value={absenceType.id}>
                    {absenceType.name}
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
      ) : items.length === 0 ? (
        <EmptyState title="Нет записей отсутствия" description="Создайте новую запись для учета отпусков и командировок." />
      ) : (
        <Paper>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Сотрудник</TableCell>
                <TableCell>Тип отсутствия</TableCell>
                <TableCell>Период</TableCell>
                <TableCell>Причина</TableCell>
                <TableCell>Согласовал</TableCell>
                <TableCell align="right">Действия</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {items.map((item) => (
                <TableRow key={item.id} hover>
                  <TableCell>{`${item.employee?.lastName ?? ''} ${item.employee?.firstName ?? ''}`}</TableCell>
                  <TableCell>{item.absenceType?.name}</TableCell>
                  <TableCell>
                    {formatDate(item.startDate)} - {formatDate(item.endDate)}
                  </TableCell>
                  <TableCell>{item.reason || '-'}</TableCell>
                  <TableCell>{item.approvedBy?.fullName || '-'}</TableCell>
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
                    {canEdit ? (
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

      <VacationFormModal
        open={modalOpen}
        initial={selected}
        employees={employees}
        absenceTypes={absenceTypes}
        onClose={() => {
          setModalOpen(false);
          setSelected(null);
        }}
        onSubmit={handleSubmit}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Удалить запись отсутствия?"
        description="Запись будет удалена из журнала отсутствий."
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </Box>
  );
}


