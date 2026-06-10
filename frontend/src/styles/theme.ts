import { createTheme } from '@mui/material/styles';

export const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#0E7490',
      light: '#14B8A6',
      dark: '#155E75'
    },
    secondary: {
      main: '#EA580C'
    },
    background: {
      default: '#F4F7FB',
      paper: '#FFFFFF'
    },
    text: {
      primary: '#0F172A',
      secondary: '#475569'
    }
  },
  shape: {
    borderRadius: 14
  },
  typography: {
    fontFamily: 'Manrope, sans-serif',
    h1: { fontSize: '2rem', fontWeight: 800 },
    h2: { fontSize: '1.6rem', fontWeight: 700 },
    h3: { fontSize: '1.3rem', fontWeight: 700 },
    h4: { fontSize: '1.1rem', fontWeight: 700 },
    body1: { fontSize: '0.95rem' },
    body2: { fontSize: '0.88rem' }
  },
  components: {
    MuiPaper: {
      styleOverrides: {
        root: {
          boxShadow: '0 10px 28px rgba(15, 23, 42, 0.06)'
        }
      }
    },
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          fontWeight: 700,
          borderRadius: 12
        }
      }
    },
    MuiTableHead: {
      styleOverrides: {
        root: {
          backgroundColor: '#F8FAFC'
        }
      }
    }
  }
});
