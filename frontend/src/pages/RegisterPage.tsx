import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Container,
  Grid2 as Grid,
  Stack,
  TextField,
  Typography
} from '@mui/material';
import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { registrationApi } from '../api/endpoints';
import { CameraCaptureDialog } from '../components/common/CameraCaptureDialog';
import { useAuth } from '../hooks/useAuth';
import { getErrorMessage } from '../utils/format';

export function RegisterPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { setSession } = useAuth();

  const token = params.get('token') || '';

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [invitationInfo, setInvitationInfo] = useState<{ email: string; fullName: string } | null>(null);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('Password123!');
  const [gender, setGender] = useState('Мужской');
  const [birthDate, setBirthDate] = useState('1998-01-01');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [education, setEducation] = useState('');
  const [iin, setIin] = useState('');

  const [photoUrl, setPhotoUrl] = useState('');
  const [faceSignature, setFaceSignature] = useState('');
  const [cameraOpen, setCameraOpen] = useState(false);

  useEffect(() => {
    const validateToken = async () => {
      if (!token) {
        setError('Ссылка регистрации некорректна: отсутствует token');
        setLoading(false);
        return;
      }

      try {
        const data = await registrationApi.validateToken(token);
        setInvitationInfo({ email: data.email, fullName: data.fullName });
        setUsername(data.email.split('@')[0]);
      } catch (e) {
        setError(getErrorMessage(e));
      } finally {
        setLoading(false);
      }
    };

    validateToken();
  }, [token]);

  const submit = async () => {
    try {
      setSubmitting(true);
      setError('');

      const result = await registrationApi.complete({
        token,
        username,
        password,
        gender,
        birthDate,
        phone,
        address,
        education,
        iin,
        photoUrl,
        referenceFaceSignature: faceSignature
      });

      setSession({ token: result.token, user: result.user as any });
      navigate('/my-workspace');
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" py={10}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        background: 'linear-gradient(135deg, #f0fdfa 0%, #ecfeff 45%, #f8fafc 100%)'
      }}
    >
      <Container maxWidth="md">
        <Card>
          <CardContent sx={{ p: 4 }}>
            <Stack spacing={2}>
              <Typography variant="h2">Регистрация по приглашению</Typography>
              <Typography color="text.secondary">Заполните данные для активации учетной записи сотрудника.</Typography>

              {error ? <Alert severity="error">{error}</Alert> : null}

              {invitationInfo ? (
                <Alert severity="info">
                  Приглашение: {invitationInfo.fullName} ({invitationInfo.email})
                </Alert>
              ) : null}

              <Grid container spacing={2}>
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField fullWidth label="Логин" value={username} onChange={(e) => setUsername(e.target.value)} />
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField fullWidth type="password" label="Пароль" value={password} onChange={(e) => setPassword(e.target.value)} />
                </Grid>
                <Grid size={{ xs: 12, md: 4 }}>
                  <TextField fullWidth label="Пол" value={gender} onChange={(e) => setGender(e.target.value)} />
                </Grid>
                <Grid size={{ xs: 12, md: 4 }}>
                  <TextField fullWidth type="date" label="Дата рождения" InputLabelProps={{ shrink: true }} value={birthDate} onChange={(e) => setBirthDate(e.target.value)} />
                </Grid>
                <Grid size={{ xs: 12, md: 4 }}>
                  <TextField fullWidth label="ИИН" value={iin} onChange={(e) => setIin(e.target.value)} />
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField fullWidth label="Телефон" value={phone} onChange={(e) => setPhone(e.target.value)} />
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField fullWidth label="Адрес" value={address} onChange={(e) => setAddress(e.target.value)} />
                </Grid>
                <Grid size={12}>
                  <TextField fullWidth label="Образование" value={education} onChange={(e) => setEducation(e.target.value)} />
                </Grid>
                <Grid size={12}>
                  <Stack direction="row" spacing={1}>
                    <Button variant="outlined" onClick={() => setCameraOpen(true)}>
                      Сделать фото с камеры
                    </Button>
                    <TextField fullWidth label="Face Signature" value={faceSignature} onChange={(e) => setFaceSignature(e.target.value)} />
                  </Stack>
                </Grid>
                {photoUrl ? (
                  <Grid size={12}>
                    <img src={photoUrl} alt="employee" style={{ width: 180, borderRadius: 10, border: '1px solid #e2e8f0' }} />
                  </Grid>
                ) : null}
              </Grid>

              <Button variant="contained" size="large" onClick={submit} disabled={submitting || !token}>
                {submitting ? 'Регистрация...' : 'Завершить регистрацию'}
              </Button>
            </Stack>
          </CardContent>
        </Card>
      </Container>

      <CameraCaptureDialog
        open={cameraOpen}
        title="Биометрический снимок для регистрации"
        onClose={() => setCameraOpen(false)}
        onCaptured={(payload) => {
          setPhotoUrl(payload.photoUrl);
          setFaceSignature(payload.faceSignature);
          setCameraOpen(false);
        }}
      />
    </Box>
  );
}
