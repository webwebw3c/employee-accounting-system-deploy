import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  Switch,
  TextField,
  Typography
} from '@mui/material';
import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Role, User } from '../../types';

type UserFormValues = {
  fullName: string;
  username: string;
  email: string;
  password?: string;
  roleId: number;
  isActive: boolean;
};

export function UserFormModal({
  open,
  initial,
  roles,
  onClose,
  onSubmit
}: {
  open: boolean;
  initial?: User | null;
  roles: Role[];
  onClose: () => void;
  onSubmit: (values: UserFormValues) => Promise<void>;
}) {
  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors, isSubmitting }
  } = useForm<UserFormValues>({
    defaultValues: {
      fullName: '',
      username: '',
      email: '',
      password: '',
      roleId: roles[0]?.id,
      isActive: true
    }
  });

  useEffect(() => {
    reset({
      fullName: initial?.fullName ?? '',
      username: initial?.username ?? '',
      email: initial?.email ?? '',
      password: '',
      roleId: initial?.role?.id ?? roles[0]?.id,
      isActive: initial?.isActive ?? true
    });
  }, [open, initial, roles, reset]);

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>{initial ? 'Редактировать пользователя' : 'Новый пользователь'}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} mt={1}>
          <TextField
            label="ФО"
            {...register('fullName', { required: 'Укажите ФО' })}
            error={Boolean(errors.fullName)}
            helperText={errors.fullName?.message}
          />
          <TextField
            label="Логин"
            {...register('username', { required: 'Укажите логин' })}
            disabled={Boolean(initial)}
            error={Boolean(errors.username)}
            helperText={errors.username?.message}
          />
          <TextField
            label="Email"
            {...register('email', { required: 'Укажите email' })}
            error={Boolean(errors.email)}
            helperText={errors.email?.message}
          />
          <TextField
            label={initial ? 'Новый пароль (опционально)' : 'Пароль'}
            type="password"
            {...register('password', {
              validate: (value) => {
                if (!initial && (!value || value.length < 8)) {
                  return 'Минимум 8 символов';
                }
                if (value && value.length > 0 && value.length < 8) {
                  return 'Минимум 8 символов';
                }
                return true;
              }
            })}
            error={Boolean(errors.password)}
            helperText={errors.password?.message}
          />

          <FormControl fullWidth>
            <InputLabel>Роль</InputLabel>
            <Controller
              control={control}
              name="roleId"
              render={({ field }) => (
                <Select {...field} label="Роль">
                  {roles.map((role) => (
                    <MenuItem key={role.id} value={role.id}>
                      {role.name}
                    </MenuItem>
                  ))}
                </Select>
              )}
            />
          </FormControl>

          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Typography>Активен</Typography>
            <Controller control={control} name="isActive" render={({ field }) => <Switch checked={field.value} onChange={field.onChange} />} />
          </Stack>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Отмена</Button>
        <Button variant="contained" onClick={handleSubmit(onSubmit)} disabled={isSubmitting}>
          Сохранить
        </Button>
      </DialogActions>
    </Dialog>
  );
}
