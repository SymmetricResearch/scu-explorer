import React from 'react';
import ReactDOM from 'react-dom/client';
import { ThemeProvider, CssBaseline } from '@mui/material';
import { CacheProvider } from '@emotion/react';
import { muiCache } from './styles/emotionCache';
import { theme } from './styles/theme';
import { ConfigProvider } from './contexts/ConfigContext';
import App from './App.tsx';
import './index.css';

// Fonts (use basic imports instead of variable)
import '@fontsource/inter';
import '@fontsource/source-sans-3';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <CacheProvider value={muiCache}>
      <ThemeProvider theme={theme}>
        <ConfigProvider>
          <CssBaseline />
          <App />
        </ConfigProvider>
      </ThemeProvider>
    </CacheProvider>
  </React.StrictMode>
);