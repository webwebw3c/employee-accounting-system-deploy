import { Box, Button, Typography } from '@mui/material';
import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <Box display="flex" flexDirection="column" alignItems="center" justifyContent="center" minHeight="70vh" gap={2}>
      <Typography variant="h2">404</Typography>
      <Typography color="text.secondary">Страница не найдена</Typography>
      <Button component={Link} to="/dashboard" variant="contained">
        На главную
      </Button>
    </Box>
  );
}
