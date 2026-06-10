import { Alert, Box, Button, Card, CardContent, Container, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Language, useI18n } from '../i18n';
import { getErrorMessage } from '../utils/format';

export function LoginPage() {
  const { login } = useAuth();
  const { language, setLanguage, t } = useI18n();
  const navigate = useNavigate();
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('Password123!');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    try {
      setLoading(true);
      setError('');
      await login(username, password);
      navigate('/dashboard');
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        background: 'linear-gradient(135deg, #f0fdfa 0%, #ecfeff 45%, #f8fafc 100%)'
      }}
    >
      <Container maxWidth="sm">
        <Card className="fade-in" sx={{ borderRadius: 4 }}>
          <CardContent sx={{ p: 4 }}>
            <Stack spacing={2.5}>
              <Box>
                <Stack direction="row" alignItems="center" justifyContent="space-between" gap={2}>
                  <Typography variant="h2">HR Pro Ledger</Typography>
                  <TextField
                    select
                    size="small"
                    value={language}
                    onChange={(event) => setLanguage(event.target.value as Language)}
                    sx={{ width: 96 }}
                  >
                    <MenuItem value="ru">RU</MenuItem>
                    <MenuItem value="kk">KZ</MenuItem>
                    <MenuItem value="en">EN</MenuItem>
                  </TextField>
                </Stack>
                <Typography color="text.secondary">{t('login.subtitle')}</Typography>
              </Box>
              {error ? <Alert severity="error">{error}</Alert> : null}
              <TextField label={t('login.username')} value={username} onChange={(e) => setUsername(e.target.value)} fullWidth />
              <TextField label={t('login.password')} type="password" value={password} onChange={(e) => setPassword(e.target.value)} fullWidth />
              <Button variant="contained" size="large" onClick={onSubmit} disabled={loading}>
                {loading ? t('login.loading') : t('login.submit')}
              </Button>
            </Stack>
          </CardContent>
        </Card>
      </Container>
    </Box>
  );
}
