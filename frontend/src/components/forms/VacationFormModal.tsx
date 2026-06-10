import {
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
import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { AbsenceType, Employee, Vacation } from '../../types';

type VacationFormValues = {
  employeeId: number;
  absenceTypeId: number;
  startDate: string;
  endDate: string;
  reason?: string;
};

function toIsoDate(date?: string) {
  return date ? new Date(date).toISOString().substring(0, 10) : '';
}

export function VacationFormModal({
  open,
  initial,
  employees,
  absenceTypes,
  onClose,
  onSubmit
}: {
  open: boolean;
  initial?: Vacation | null;
  employees: Employee[];
  absenceTypes: AbsenceType[];
  onClose: () => void;
  onSubmit: (values: VacationFormValues) => Promise<void>;
}) {
  const {
    handleSubmit,
    reset,
    register,
    control,
    formState: { isSubmitting }
  } = useForm<VacationFormValues>({
    defaultValues: {
      employeeId: employees[0]?.id,
      absenceTypeId: absenceTypes[0]?.id,
      startDate: '',
      endDate: '',
      reason: ''
    }
  });

  useEffect(() => {
    reset({
      employeeId: initial?.employeeId ?? employees[0]?.id,
      absenceTypeId: initial?.absenceTypeId ?? absenceTypes[0]?.id,
      startDate: toIsoDate(initial?.startDate),
      endDate: toIsoDate(initial?.endDate),
      reason: initial?.reason ?? ''
    });
  }, [open, initial, employees, absenceTypes, reset]);

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>{initial ? 'Редактировать отсутствие' : 'Добавить отсутствие'}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} mt={1}>
          <FormControl fullWidth>
            <InputLabel>Сотрудник</InputLabel>
            <Controller
              control={control}
              name="employeeId"
              render={({ field }) => (
                <Select {...field} label="Сотрудник">
                  {employees.map((employee) => (
                    <MenuItem key={employee.id} value={employee.id}>
                      {employee.lastName} {employee.firstName} ({employee.personnelNumber})
                    </MenuItem>
                  ))}
                </Select>
              )}
            />
          </FormControl>

          <FormControl fullWidth>
            <InputLabel>Тип отсутствия</InputLabel>
            <Controller
              control={control}
              name="absenceTypeId"
              render={({ field }) => (
                <Select {...field} label="Тип отсутствия">
                  {absenceTypes.map((absenceType) => (
                    <MenuItem key={absenceType.id} value={absenceType.id}>
                      {absenceType.name}
                    </MenuItem>
                  ))}
                </Select>
              )}
            />
          </FormControl>

          <Grid container spacing={2}>
            <Grid size={6}>
              <TextField fullWidth type="date" label="Дата начала" InputLabelProps={{ shrink: true }} {...register('startDate')} />
            </Grid>
            <Grid size={6}>
              <TextField fullWidth type="date" label="Дата окончания" InputLabelProps={{ shrink: true }} {...register('endDate')} />
            </Grid>
          </Grid>

          <TextField fullWidth label="Причина" multiline minRows={2} {...register('reason')} />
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
