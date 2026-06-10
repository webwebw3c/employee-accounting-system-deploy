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
import { Position } from '../../types';

type PositionFormValues = {
  name: string;
  grade: string;
  description: string;
};

export function PositionFormModal({
  open,
  initial,
  onClose,
  onSubmit
}: {
  open: boolean;
  initial?: Position | null;
  onClose: () => void;
  onSubmit: (values: PositionFormValues) => Promise<void>;
}) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting }
  } = useForm<PositionFormValues>({
    defaultValues: {
      name: '',
      grade: '',
      description: ''
    }
  });

  useEffect(() => {
    reset({
      name: initial?.name ?? '',
      grade: initial?.grade ?? '',
      description: initial?.description ?? ''
    });
  }, [initial, open, reset]);

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>{initial ? 'Редактировать должность' : 'Новая должность'}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} mt={1}>
          <TextField
            label="Название должности"
            {...register('name', { required: 'Укажите название должности' })}
            error={Boolean(errors.name)}
            helperText={errors.name?.message}
          />
          <TextField label="Грейд" {...register('grade')} placeholder="Например: Junior / Middle / Senior" />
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
