import { Box, Button, Typography } from '@mui/material';
import { ReactNode } from 'react';

export function EmptyState({
  title,
  description,
  action
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <Box
      sx={{
        textAlign: 'center',
        py: 8,
        border: '1px dashed #CBD5E1',
        borderRadius: 3,
        backgroundColor: '#FFFFFF'
      }}
    >
      <Typography variant="h4" mb={1}>
        {title}
      </Typography>
      <Typography color="text.secondary" mb={2}>
        {description}
      </Typography>
      {action ?? <Button sx={{ visibility: 'hidden' }}>.</Button>}
    </Box>
  );
}
