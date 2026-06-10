import { CameraAlt, Event, ExitToApp, Login, Send } from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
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
import { attendanceApi, leaveRequestsApi, lookupApi, workspaceApi } from '../api/endpoints';
import { CameraCaptureDialog } from '../components/common/CameraCaptureDialog';
import { EmptyState } from '../components/common/EmptyState';
import { PageHeader } from '../components/common/PageHeader';
import { useAuth } from '../hooks/useAuth';
import { useNotification } from '../hooks/useNotification';
import { AbsenceType, AttendanceRecord, LeaveRequest, WorkspaceSummary, getEffectiveRole } from '../types';
import { formatDate, getErrorMessage } from '../utils/format';

export function MyWorkspacePage() {
  const { user } = useAuth();
  const { notify } = useNotification();

  const [summary, setSummary] = useState<WorkspaceSummary | null>(null);
  const [absenceTypes, setAbsenceTypes] = useState<AbsenceType[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const [cameraMode, setCameraMode] = useState<'CHECK_IN' | 'CHECK_OUT' | null>(null);
  const [lastCameraPayload, setLastCameraPayload] = useState<{ photoUrl: string; faceSignature: string } | null>(null);

  const [requestAbsenceTypeId, setRequestAbsenceTypeId] = useState<number | ''>('');
  const [requestStartDate, setRequestStartDate] = useState('');
  const [requestEndDate, setRequestEndDate] = useState('');
  const [requestReason, setRequestReason] = useState('');

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [workspace, lookup, myAttendance] = await Promise.all([
        workspaceApi.summary(),
        lookupApi.getOptions(),
        attendanceApi.my()
      ]);

      setSummary(workspace);
      setAbsenceTypes(lookup.absenceTypes);
      setAttendance(myAttendance);
      setRequestAbsenceTypeId(lookup.absenceTypes[0]?.id ?? '');
    } catch (e) {
      notify(getErrorMessage(e), 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const submitLeaveRequest = async () => {
    if (!requestAbsenceTypeId || !requestStartDate || !requestEndDate) {
      notify('Заполните тип и даты заявки', 'warning');
      return;
    }

    try {
      await leaveRequestsApi.createMy({
        absenceTypeId: Number(requestAbsenceTypeId),
        startDate: requestStartDate,
        endDate: requestEndDate,
        reason: requestReason
      });
      notify('Заявка отправлена на согласование', 'success');
      setRequestReason('');
      fetchData();
    } catch (e) {
      notify(getErrorMessage(e), 'error');
    }
  };

  const performCheckIn = async () => {
    if (!lastCameraPayload) {
      notify('Сначала сделайте снимок с камеры', 'warning');
      return;
    }

    try {
      await attendanceApi.checkIn({
        checkInPhotoUrl: lastCameraPayload.photoUrl,
        faceSignature: lastCameraPayload.faceSignature,
        location: 'Рабочее место'
      });
      notify('Вы успешно отмечены как присутствующий', 'success');
      setLastCameraPayload(null);
      fetchData();
    } catch (e) {
      notify(getErrorMessage(e), 'error');
    }
  };

  const performCheckOut = async () => {
    if (!lastCameraPayload) {
      notify('Сначала сделайте снимок с камеры', 'warning');
      return;
    }

    try {
      await attendanceApi.checkOut({
        checkOutPhotoUrl: lastCameraPayload.photoUrl
      });
      notify('Отметка об уходе сохранена', 'success');
      setLastCameraPayload(null);
      fetchData();
    } catch (e) {
      notify(getErrorMessage(e), 'error');
    }
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" py={8}>
        <CircularProgress />
      </Box>
    );
  }

  if (!summary) {
    return null;
  }

  const canUseSelfService = ['EMPLOYEE', 'DIRECTOR'].includes(getEffectiveRole(user?.role));

  return (
    <Box className="fade-in">
      <PageHeader title="Личный кабинет" subtitle="Отметка присутствия, заявки на отсутствия и персональная информация" />

      {!canUseSelfService ? (
        <Alert severity="info" sx={{ mb: 2 }}>
          Для роли {user?.role} доступны просмотровые данные личного кабинета.
        </Alert>
      ) : null}

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 4 }}>
          <Card>
            <CardContent>
              <Typography variant="h4" mb={1.5}>
                Профиль сотрудника
              </Typography>
              <Typography><b>ФИО:</b> {summary.employee ? `${summary.employee.lastName} ${summary.employee.firstName}` : summary.user.fullName}</Typography>
              <Typography><b>Табельный:</b> {summary.employee?.personnelNumber || '-'}</Typography>
              <Typography><b>Отдел:</b> {summary.employee?.department?.name || '-'}</Typography>
              <Typography><b>Должность:</b> {summary.employee?.position?.name || '-'}</Typography>
              <Typography><b>Статус:</b> {summary.employee?.status?.name || '-'}</Typography>
              <Typography><b>Непрочитанные уведомления:</b> {summary.notificationsUnread}</Typography>
            </CardContent>
          </Card>

          <Card sx={{ mt: 2 }}>
            <CardContent>
              <Typography variant="h4" mb={1.5}>
                Присутствие
              </Typography>
              <Stack spacing={1.5}>
                <Chip
                  label={summary.attendanceOpen ? 'Сейчас на работе' : 'Смена не открыта'}
                  color={summary.attendanceOpen ? 'success' : 'default'}
                />
                <Button variant="outlined" startIcon={<CameraAlt />} onClick={() => setCameraMode('CHECK_IN')}>
                  Камера для входа
                </Button>
                <Button variant="contained" color="success" startIcon={<Login />} onClick={performCheckIn}>
                  Я на работе
                </Button>
                <Button variant="outlined" startIcon={<CameraAlt />} onClick={() => setCameraMode('CHECK_OUT')}>
                  Камера для выхода
                </Button>
                <Button variant="contained" color="warning" startIcon={<ExitToApp />} onClick={performCheckOut}>
                  Я ушел
                </Button>
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, lg: 8 }}>
          <Paper sx={{ p: 2, mb: 2 }}>
            <Typography variant="h4" mb={1.5}>
              Подать заявку на отсутствие
            </Typography>
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, md: 4 }}>
                <FormControl fullWidth>
                  <InputLabel>Тип отсутствия</InputLabel>
                  <Select
                    label="Тип отсутствия"
                    value={requestAbsenceTypeId}
                    onChange={(e) => setRequestAbsenceTypeId(e.target.value as number | '')}
                  >
                    {absenceTypes.map((type) => (
                      <MenuItem key={type.id} value={type.id}>
                        {type.name}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12, md: 3 }}>
                <TextField fullWidth type="date" label="Дата начала" InputLabelProps={{ shrink: true }} value={requestStartDate} onChange={(e) => setRequestStartDate(e.target.value)} />
              </Grid>
              <Grid size={{ xs: 12, md: 3 }}>
                <TextField fullWidth type="date" label="Дата окончания" InputLabelProps={{ shrink: true }} value={requestEndDate} onChange={(e) => setRequestEndDate(e.target.value)} />
              </Grid>
              <Grid size={{ xs: 12, md: 2 }}>
                <Button fullWidth variant="contained" startIcon={<Send />} onClick={submitLeaveRequest} sx={{ height: '100%' }}>
                  Отправить
                </Button>
              </Grid>
              <Grid size={12}>
                <TextField fullWidth multiline minRows={2} label="Причина" value={requestReason} onChange={(e) => setRequestReason(e.target.value)} />
              </Grid>
            </Grid>
          </Paper>

          <Paper sx={{ p: 2, mb: 2 }}>
            <Typography variant="h4" mb={1.5}>
              Мои заявки
            </Typography>
            {summary.leaveRequests.length === 0 ? (
              <EmptyState title="Заявок пока нет" description="После отправки они появятся в этом списке." />
            ) : (
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Тип</TableCell>
                    <TableCell>Период</TableCell>
                    <TableCell>Статус</TableCell>
                    <TableCell>Комментарий</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {summary.leaveRequests.map((request) => (
                    <TableRow key={request.id} hover>
                      <TableCell>{request.absenceType?.name}</TableCell>
                      <TableCell>
                        {formatDate(request.startDate)} - {formatDate(request.endDate)}
                      </TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          label={request.status}
                          color={request.status === 'APPROVED' ? 'success' : request.status === 'REJECTED' ? 'error' : 'warning'}
                        />
                      </TableCell>
                      <TableCell>{request.reviewComment || '-'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Paper>

          <Paper sx={{ p: 2 }}>
            <Typography variant="h4" mb={1.5}>
              История посещаемости
            </Typography>
            {attendance.length === 0 ? (
              <EmptyState title="Нет отметок" description="Отметьтесь как присутствующий, чтобы увидеть историю." />
            ) : (
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Дата</TableCell>
                    <TableCell>Вход</TableCell>
                    <TableCell>Выход</TableCell>
                    <TableCell>Статус</TableCell>
                    <TableCell>Face Score</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {attendance.map((record) => (
                    <TableRow key={record.id} hover>
                      <TableCell>{formatDate(record.checkInAt)}</TableCell>
                      <TableCell>{new Date(record.checkInAt).toLocaleTimeString('ru-RU')}</TableCell>
                      <TableCell>{record.checkOutAt ? new Date(record.checkOutAt).toLocaleTimeString('ru-RU') : '-'}</TableCell>
                      <TableCell>{record.status}</TableCell>
                      <TableCell>{typeof record.verificationScore === 'number' ? record.verificationScore.toFixed(2) : '-'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Paper>
        </Grid>
      </Grid>

      <CameraCaptureDialog
        open={Boolean(cameraMode)}
        title={cameraMode === 'CHECK_OUT' ? 'Камера: отметка ухода' : 'Камера: отметка прихода'}
        onClose={() => setCameraMode(null)}
        onCaptured={(payload) => {
          setLastCameraPayload(payload);
          setCameraMode(null);
          notify('Снимок сохранен. Теперь нажмите кнопку подтверждения.', 'success');
        }}
      />
    </Box>
  );
}


