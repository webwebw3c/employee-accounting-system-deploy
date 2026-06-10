import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  Grid2 as Grid,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  TextField
} from '@mui/material';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Department, Employee, EmployeeStatus, Position, Schedule, User } from '../../types';
import { CameraCaptureDialog } from '../common/CameraCaptureDialog';

type EmployeeFormValues = {
  userId?: number;
  managerUserId?: number;
  personnelNumber: string;
  iin?: string;
  lastName: string;
  firstName: string;
  middleName?: string;
  gender: string;
  birthDate: string;
  phone?: string;
  email?: string;
  address?: string;
  education?: string;
  workExperienceY: number;
  hireDate: string;
  dismissalDate?: string;
  employmentType: string;
  photoUrl?: string;
  referenceFaceSignature?: string;
  note?: string;
  departmentId: number;
  positionId: number;
  statusId: number;
  scheduleId?: number;
};

function toIsoDate(date?: string | null) {
  if (!date) return '';
  return new Date(date).toISOString().substring(0, 10);
}

export function EmployeeFormModal({
  open,
  initial,
  departments,
  positions,
  statuses,
  schedules,
  users,
  onClose,
  onSubmit
}: {
  open: boolean;
  initial?: Employee | null;
  departments: Department[];
  positions: Position[];
  statuses: EmployeeStatus[];
  schedules: Schedule[];
  users: Array<Pick<User, 'id' | 'fullName' | 'username'>>;
  onClose: () => void;
  onSubmit: (values: EmployeeFormValues) => Promise<void>;
}) {
  const [cameraOpen, setCameraOpen] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    control,
    setValue,
    watch,
    formState: { errors, isSubmitting }
  } = useForm<EmployeeFormValues>({
    defaultValues: {
      personnelNumber: '',
      iin: '',
      lastName: '',
      firstName: '',
      middleName: '',
      gender: 'Мужской',
      birthDate: '',
      phone: '',
      email: '',
      address: '',
      education: '',
      workExperienceY: 0,
      hireDate: '',
      dismissalDate: '',
      employmentType: 'Полная занятость',
      photoUrl: '',
      referenceFaceSignature: '',
      note: '',
      departmentId: departments[0]?.id,
      positionId: positions[0]?.id,
      statusId: statuses[0]?.id,
      scheduleId: schedules[0]?.id
    }
  });

  useEffect(() => {
    reset({
      userId: initial?.userId ?? undefined,
      managerUserId: undefined,
      personnelNumber: initial?.personnelNumber ?? '',
      iin: initial?.iin ?? '',
      lastName: initial?.lastName ?? '',
      firstName: initial?.firstName ?? '',
      middleName: initial?.middleName ?? '',
      gender: initial?.gender ?? 'Мужской',
      birthDate: toIsoDate(initial?.birthDate),
      phone: initial?.phone ?? '',
      email: initial?.email ?? '',
      address: initial?.address ?? '',
      education: initial?.education ?? '',
      workExperienceY: initial?.workExperienceY ?? 0,
      hireDate: toIsoDate(initial?.hireDate),
      dismissalDate: toIsoDate(initial?.dismissalDate),
      employmentType: initial?.employmentType ?? 'Полная занятость',
      photoUrl: initial?.photoUrl ?? '',
      referenceFaceSignature: initial?.referenceFaceSignature ?? '',
      note: initial?.note ?? '',
      departmentId: initial?.departmentId ?? departments[0]?.id,
      positionId: initial?.positionId ?? positions[0]?.id,
      statusId: initial?.statusId ?? statuses[0]?.id,
      scheduleId: initial?.scheduleId ?? schedules[0]?.id
    });
  }, [open, initial, departments, positions, statuses, schedules, reset]);

  const photoUrl = watch('photoUrl');
  const hireDate = watch('hireDate');

  return (
    <>
      <Dialog open={open} onClose={onClose} maxWidth="lg" fullWidth>
        <DialogTitle>{initial ? 'Редактировать сотрудника' : 'Новый сотрудник'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} mt={1}>
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, md: 3 }}>
                <TextField
                  fullWidth
                  label="Табельный номер"
                  {...register('personnelNumber', { required: 'Укажите табельный номер' })}
                  error={Boolean(errors.personnelNumber)}
                  helperText={errors.personnelNumber?.message}
                />
              </Grid>
              <Grid size={{ xs: 12, md: 3 }}>
                <TextField
                  fullWidth
                  label="ИИН"
                  {...register('iin', {
                    pattern: {
                      value: /^$|^\d{12}$/,
                      message: 'ИИН должен состоять ровно из 12 цифр'
                    }
                  })}
                  error={Boolean(errors.iin)}
                  helperText={errors.iin?.message || 'Можно оставить пустым, если ИИН неизвестен'}
                />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <FormControl fullWidth>
                  <InputLabel>Связанный пользователь</InputLabel>
                  <Controller
                    control={control}
                    name="userId"
                    render={({ field }) => (
                      <Select {...field} value={field.value ?? ''} label="Связанный пользователь">
                        <MenuItem value="">Не назначен</MenuItem>
                        {users.map((u) => (
                          <MenuItem key={u.id} value={u.id}>
                            {u.fullName} ({u.username})
                          </MenuItem>
                        ))}
                      </Select>
                    )}
                  />
                </FormControl>
              </Grid>

              <Grid size={{ xs: 12, md: 4 }}>
                <TextField
                  fullWidth
                  label="Фамилия"
                  {...register('lastName', { required: 'Укажите фамилию', minLength: { value: 2, message: 'Минимум 2 символа' } })}
                  error={Boolean(errors.lastName)}
                  helperText={errors.lastName?.message}
                />
              </Grid>
              <Grid size={{ xs: 12, md: 4 }}>
                <TextField
                  fullWidth
                  label="Имя"
                  {...register('firstName', { required: 'Укажите имя', minLength: { value: 2, message: 'Минимум 2 символа' } })}
                  error={Boolean(errors.firstName)}
                  helperText={errors.firstName?.message}
                />
              </Grid>
              <Grid size={{ xs: 12, md: 4 }}>
                <TextField fullWidth label="Отчество" {...register('middleName')} />
              </Grid>

              <Grid size={{ xs: 12, md: 3 }}>
                <FormControl fullWidth>
                  <InputLabel>Пол</InputLabel>
                  <Controller
                    control={control}
                    name="gender"
                    render={({ field }) => (
                      <Select {...field} label="Пол">
                        <MenuItem value="Мужской">Мужской</MenuItem>
                        <MenuItem value="Женский">Женский</MenuItem>
                      </Select>
                    )}
                  />
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12, md: 3 }}>
                <TextField
                  fullWidth
                  type="date"
                  label="Дата рождения"
                  InputLabelProps={{ shrink: true }}
                  {...register('birthDate', { required: 'Укажите дату рождения' })}
                  error={Boolean(errors.birthDate)}
                  helperText={errors.birthDate?.message}
                />
              </Grid>
              <Grid size={{ xs: 12, md: 3 }}>
                <TextField
                  fullWidth
                  type="date"
                  label="Дата приема"
                  InputLabelProps={{ shrink: true }}
                  {...register('hireDate', { required: 'Укажите дату приема' })}
                  error={Boolean(errors.hireDate)}
                  helperText={errors.hireDate?.message}
                />
              </Grid>
              <Grid size={{ xs: 12, md: 3 }}>
                <TextField
                  fullWidth
                  type="date"
                  label="Дата увольнения"
                  InputLabelProps={{ shrink: true }}
                  {...register('dismissalDate', {
                    validate: (value) =>
                      !value || !hireDate || new Date(value) >= new Date(hireDate) || 'Дата увольнения не может быть раньше даты приема'
                  })}
                  error={Boolean(errors.dismissalDate)}
                  helperText={errors.dismissalDate?.message}
                />
              </Grid>

              <Grid size={{ xs: 12, md: 4 }}>
                <TextField fullWidth label="Телефон" {...register('phone')} />
              </Grid>
              <Grid size={{ xs: 12, md: 4 }}>
                <TextField fullWidth label="Email" {...register('email')} />
              </Grid>
              <Grid size={{ xs: 12, md: 4 }}>
                <TextField
                  fullWidth
                  type="number"
                  label="Стаж (лет)"
                  {...register('workExperienceY', {
                    valueAsNumber: true,
                    min: { value: 0, message: 'Стаж не может быть отрицательным' }
                  })}
                  error={Boolean(errors.workExperienceY)}
                  helperText={errors.workExperienceY?.message}
                />
              </Grid>

              <Grid size={{ xs: 12, md: 6 }}>
                <TextField fullWidth label="Адрес" {...register('address')} />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField fullWidth label="Образование" {...register('education')} />
              </Grid>

              <Grid size={{ xs: 12, md: 3 }}>
                <FormControl fullWidth>
                  <InputLabel>Отдел</InputLabel>
                  <Controller
                    control={control}
                    name="departmentId"
                    render={({ field }) => (
                      <Select {...field} label="Отдел">
                        {departments.map((department) => (
                          <MenuItem key={department.id} value={department.id}>
                            {department.name}
                          </MenuItem>
                        ))}
                      </Select>
                    )}
                  />
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12, md: 3 }}>
                <FormControl fullWidth>
                  <InputLabel>Должность</InputLabel>
                  <Controller
                    control={control}
                    name="positionId"
                    render={({ field }) => (
                      <Select {...field} label="Должность">
                        {positions.map((position) => (
                          <MenuItem key={position.id} value={position.id}>
                            {position.name} {position.grade ? `(${position.grade})` : ''}
                          </MenuItem>
                        ))}
                      </Select>
                    )}
                  />
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12, md: 3 }}>
                <FormControl fullWidth>
                  <InputLabel>Статус</InputLabel>
                  <Controller
                    control={control}
                    name="statusId"
                    render={({ field }) => (
                      <Select {...field} label="Статус">
                        {statuses.map((status) => (
                          <MenuItem key={status.id} value={status.id}>
                            {status.name}
                          </MenuItem>
                        ))}
                      </Select>
                    )}
                  />
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12, md: 3 }}>
                <FormControl fullWidth>
                  <InputLabel>График</InputLabel>
                  <Controller
                    control={control}
                    name="scheduleId"
                    render={({ field }) => (
                      <Select {...field} value={field.value ?? ''} label="График">
                        <MenuItem value="">Не указан</MenuItem>
                        {schedules.map((schedule) => (
                          <MenuItem key={schedule.id} value={schedule.id}>
                            {schedule.name}
                          </MenuItem>
                        ))}
                      </Select>
                    )}
                  />
                </FormControl>
              </Grid>

              <Grid size={{ xs: 12, md: 6 }}>
                <TextField fullWidth label="Тип занятости" {...register('employmentType')} />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  fullWidth
                  label="Фото сотрудника"
                  value={photoUrl ? 'Фото добавлено' : 'Фото не добавлено'}
                  InputProps={{ readOnly: true }}
                  helperText="Используйте кнопку ниже, чтобы сделать фото с камеры"
                />
                <input type="hidden" {...register('photoUrl')} />
              </Grid>

              <Grid size={12}>
                <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                  <Button variant="outlined" onClick={() => setCameraOpen(true)}>
                    {photoUrl ? 'Переснять фото' : 'Сделать фото с камеры'}
                  </Button>
                  <TextField
                    fullWidth
                    label="Face Signature"
                    {...register('referenceFaceSignature')}
                    helperText="Автоматически заполняется при фото с камеры"
                  />
                </Stack>
              </Grid>

              {photoUrl ? (
                <Grid size={12}>
                  <Alert severity="success" sx={{ mb: 1 }}>
                    Фото и эталон лица добавлены. При отметке посещаемости система будет сравнивать новое фото с этим эталоном.
                  </Alert>
                  <img src={photoUrl} alt="employee" style={{ width: 180, borderRadius: 12, border: '1px solid #e2e8f0' }} />
                </Grid>
              ) : null}

              <Grid size={12}>
                <TextField fullWidth multiline minRows={3} label="Примечание" {...register('note')} />
              </Grid>
            </Grid>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Отмена</Button>
          <Button variant="contained" onClick={handleSubmit(onSubmit)} disabled={isSubmitting}>
            Сохранить
          </Button>
        </DialogActions>
      </Dialog>

      <CameraCaptureDialog
        open={cameraOpen}
        title="Фото сотрудника и эталон лица"
        onClose={() => setCameraOpen(false)}
        onCaptured={(result) => {
          setValue('photoUrl', result.photoUrl);
          setValue('referenceFaceSignature', result.faceSignature);
          setCameraOpen(false);
        }}
      />
    </>
  );
}

