import { Box, Button, Typography } from '@mui/material';
import { ReactNode } from 'react';

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <Box
      sx={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: { xs: 'flex-start', md: 'center' },
        gap: 2,
        flexWrap: 'wrap',
        mb: 2
      }}
    >
      <Box>
        <Typography variant="h3">{title}</Typography>
        {subtitle ? (
          <Typography variant="body2" color="text.secondary" mt={0.5}>
            {subtitle}
          </Typography>
        ) : null}
      </Box>
      {action ?? <Button sx={{ visibility: 'hidden' }}>.</Button>}
    </Box>
  );
}
