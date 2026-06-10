import { CameraAlt, FlipCameraAndroid } from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  Typography
} from '@mui/material';
import { useEffect, useRef, useState } from 'react';
import { createImageFromVideo, generateFaceSignatureFromDataUrl } from '../../utils/face';

type CameraCaptureResult = {
  photoUrl: string;
  faceSignature: string;
};

export function CameraCaptureDialog({
  open,
  title,
  onClose,
  onCaptured
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  onCaptured: (result: CameraCaptureResult) => void;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [error, setError] = useState('');
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) {
      stopStream();
      setError('');
      setPreview(null);
      return;
    }

    const startCamera = async () => {
      try {
        setError('');
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user' },
          audio: false
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
      } catch {
        setError('Не удалось открыть камеру. Проверьте разрешения браузера.');
      }
    };

    startCamera();

    return () => stopStream();
  }, [open]);

  const stopStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  };

  const handleShot = async () => {
    if (!videoRef.current) return;

    try {
      setBusy(true);
      const photoUrl = await createImageFromVideo(videoRef.current);
      const faceSignature = await generateFaceSignatureFromDataUrl(photoUrl);
      setPreview(photoUrl);
      onCaptured({ photoUrl, faceSignature });
    } catch {
      setError('Не удалось сделать снимок и извлечь лицо. Попробуйте еще раз.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        <Stack spacing={2}>
          {error ? <Alert severity="error">{error}</Alert> : null}

          <Box sx={{ borderRadius: 2, overflow: 'hidden', background: '#0f172a', minHeight: 260 }}>
            <video ref={videoRef} style={{ width: '100%', display: 'block' }} muted playsInline />
          </Box>

          {preview ? (
            <Box>
              <Typography variant="body2" color="text.secondary" mb={1}>
                Последний кадр
              </Typography>
              <img src={preview} alt="preview" style={{ width: '100%', borderRadius: 8, border: '1px solid #e2e8f0' }} />
            </Box>
          ) : null}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Закрыть</Button>
        <Button variant="outlined" startIcon={<FlipCameraAndroid />} onClick={handleShot} disabled={busy}>
          {busy ? 'Обработка...' : 'Сделать снимок'}
        </Button>
        <Button variant="contained" startIcon={<CameraAlt />} onClick={handleShot} disabled={busy}>
          Использовать кадр
        </Button>
      </DialogActions>
    </Dialog>
  );
}
