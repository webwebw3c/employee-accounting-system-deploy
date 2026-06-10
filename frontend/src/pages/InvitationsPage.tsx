import { Add, ContentCopy } from '@mui/icons-material';
import {
  Box,
  Button,
  CircularProgress,
  FormControl,
  Grid2 as Grid,
  InputLabel,
  MenuItem,
  Paper,
  Select,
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
import { invitationsApi, lookupApi } from '../api/endpoints';
import { EmptyState } from '../components/common/EmptyState';
import { PageHeader } from '../components/common/PageHeader';
import { useNotification } from '../hooks/useNotification';
import { Department, Invitation, Position, Role } from '../types';
import { formatDate, getErrorMessage } from '../utils/format';

export function InvitationsPage() {
  const { notify } = useNotification();

  const [items, setItems] = useState<Invitation[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [positions, setPositions] = useState<Position[]>([]);

  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [roleId, setRoleId] = useState<number | ''>('');
  const [departmentId, setDepartmentId] = useState<number | ''>('');
  const [positionId, setPositionId] = useState<number | ''>('');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [invitations, lookup] = await Promise.all([invitationsApi.list(), lookupApi.getOptions()]);
      setItems(invitations);
      setRoles(lookup.roles);
      setDepartments(lookup.departments);
      setPositions(lookup.positions);
      const employeeRole = lookup.roles.find((r) => r.name === 'EMPLOYEE');
      setRoleId(employeeRole?.id ?? '');
    } catch (e) {
      notify(getErrorMessage(e), 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const createInvitation = async () => {
    if (!email || !fullName || !roleId) {
      notify('Заполните обязательные поля приглашения', 'warning');
      return;
    }

    try {
      setSaving(true);
      const invitation = await invitationsApi.create({
        email,
        fullName,
        roleId,
        departmentId: departmentId || undefined,
        positionId: positionId || undefined
      });

      if (invitation.registrationLink) {
        await navigator.clipboard.writeText(invitation.registrationLink);
      }

      notify('Приглашение создано, ссылка скопирована в буфер обмена', 'success');
      setEmail('');
      setFullName('');
      setDepartmentId('');
      setPositionId('');
      fetchData();
    } catch (e) {
      notify(getErrorMessage(e), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box className="fade-in">
      <PageHeader title="Приглашения в систему" subtitle="Регистрация сотрудников по защищенной ссылке-приглашению" />

      <Paper sx={{ p: 2, mb: 2 }}>
        <Typography variant="h4" mb={2}>
          Создать приглашение
        </Typography>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 4 }}>
            <TextField fullWidth label="Email сотрудника" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Grid>
          <Grid size={{ xs: 12, md: 4 }}>
            <TextField fullWidth label="ФИО сотрудника" value={fullName} onChange={(e) => setFullName(e.target.value)} />
          </Grid>
          <Grid size={{ xs: 12, md: 4 }}>
            <FormControl fullWidth>
              <InputLabel>Роль</InputLabel>
              <Select label="Роль" value={roleId} onChange={(e) => setRoleId(e.target.value as number | '')}>
                {roles.map((role) => (
                  <MenuItem key={role.id} value={role.id}>
                    {role.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid size={{ xs: 12, md: 4 }}>
            <FormControl fullWidth>
              <InputLabel>Отдел</InputLabel>
              <Select label="Отдел" value={departmentId} onChange={(e) => setDepartmentId(e.target.value as number | '')}>
                <MenuItem value="">Не указан</MenuItem>
                {departments.map((department) => (
                  <MenuItem key={department.id} value={department.id}>
                    {department.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid size={{ xs: 12, md: 4 }}>
            <FormControl fullWidth>
              <InputLabel>Должность</InputLabel>
              <Select label="Должность" value={positionId} onChange={(e) => setPositionId(e.target.value as number | '')}>
                <MenuItem value="">Не указана</MenuItem>
                {positions.map((position) => (
                  <MenuItem key={position.id} value={position.id}>
                    {position.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
        </Grid>

        <Stack direction="row" justifyContent="flex-end" mt={2}>
          <Button startIcon={<Add />} variant="contained" onClick={createInvitation} disabled={saving}>
            {saving ? 'Создание...' : 'Создать приглашение'}
          </Button>
        </Stack>
      </Paper>

      {loading ? (
        <Box display="flex" justifyContent="center" py={8}>
          <CircularProgress />
        </Box>
      ) : items.length === 0 ? (
        <EmptyState title="Приглашений пока нет" description="Создайте первое приглашение для регистрации сотрудника." />
      ) : (
        <Paper>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Email</TableCell>
                <TableCell>ФИО</TableCell>
                <TableCell>Роль</TableCell>
                <TableCell>Срок действия</TableCell>
                <TableCell>Статус</TableCell>
                <TableCell>Ссылка</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {items.map((item) => (
                <TableRow key={item.id} hover>
                  <TableCell>{item.email}</TableCell>
                  <TableCell>{item.fullName}</TableCell>
                  <TableCell>{item.role?.name}</TableCell>
                  <TableCell>{formatDate(item.expiresAt)}</TableCell>
                  <TableCell>{item.isUsed ? 'Использовано' : 'Активно'}</TableCell>
                  <TableCell>
                    {item.registrationLink ? (
                      <Button
                        size="small"
                        startIcon={<ContentCopy />}
                        onClick={async () => {
                          await navigator.clipboard.writeText(item.registrationLink!);
                          notify('Ссылка скопирована', 'success');
                        }}
                      >
                        Копировать
                      </Button>
                    ) : (
                      item.token
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Paper>
      )}
    </Box>
  );
}

