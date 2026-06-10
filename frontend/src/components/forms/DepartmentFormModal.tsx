import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField
} from '@mui/material';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Department } from '../../types';

type DepartmentFormValues = {
  name: string;
  code: string;
  description: string;
};

export function DepartmentFormModal({
  open,
  initial,
  onClose,
  onSubmit
}: {
  open: boolean;
  initial?: Department | null;
  onClose: () => void;
  onSubmit: (values: DepartmentFormValues) => Promise<void>;
}) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting }
  } = useForm<DepartmentFormValues>({
    defaultValues: {
      name: '',
      code: '',
      description: ''
    }
  });

  useEffect(() => {
    reset({
      name: initial?.name ?? '',
      code: initial?.code ?? '',
      description: initial?.description ?? ''
    });
  }, [initial, open, reset]);

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>{initial ? 'Редактировать отдел' : 'Новый отдел'}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} mt={1}>
          <TextField
            label="Название отдела"
            {...register('name', { required: 'Укажите название' })}
            error={Boolean(errors.name)}
            helperText={errors.name?.message}
          />
          <TextField
            label="Код отдела"
            {...register('code', { required: 'Укажите код' })}
            error={Boolean(errors.code)}
            helperText={errors.code?.message}
          />
          <TextField label="Описание" multiline minRows={3} {...register('description')} />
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
