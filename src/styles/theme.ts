import { createTheme } from '@mui/material/styles';
import { brand } from './brand.tokens';

export const theme = createTheme({
  palette: {
    mode: 'dark',
    primary: { main: brand.primary },
    secondary: { main: brand.secondary },
    warning: { main: brand.accent },
    background: { default: '#0B1020', paper: '#11162A' },
  },
  typography: {
    fontFamily: brand.font.body,
    h1: { fontFamily: brand.font.heading, fontWeight: 700 },
    h2: { fontFamily: brand.font.heading, fontWeight: 700 },
    h3: { fontFamily: brand.font.heading, fontWeight: 700 },
    button: { textTransform: 'none', fontWeight: 600 },
  },
  components: {
    MuiButton: { styleOverrides: { root: { borderRadius: 8 } } },
    MuiCard:   { styleOverrides: { root: { borderRadius: 12 } } },
  }
});