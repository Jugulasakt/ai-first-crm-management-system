import React, { createContext, useContext, useState, useMemo } from 'react';
import { createTheme, ThemeProvider, CssBaseline } from '@mui/material';

const ThemeModeContext = createContext({
  toggleThemeMode: () => {},
  isDarkMode: true,
  isAiOpen: true,
  toggleAiPanel: () => {},
});

export const useThemeMode = () => useContext(ThemeModeContext);

export const ThemeModeProvider = ({ children }) => {
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [isAiOpen, setIsAiOpen] = useState(true);

  const toggleThemeMode = () => {
    setIsDarkMode((prev) => !prev);
  };

  const toggleAiPanel = () => {
    setIsAiOpen((prev) => !prev);
  };

  const theme = useMemo(
    () =>
      createTheme({
        palette: {
          mode: isDarkMode ? 'dark' : 'light',
          primary: {
            main: '#a78bfa', // violet-400
            dark: '#7c3aed',
            light: '#c084fc',
          },
          secondary: {
            main: '#22d3ee', // cyan-400
            dark: '#0891b2',
            light: '#67e8f9',
          },
          background: {
            default: isDarkMode ? '#09070f' : '#f8fafc',
            paper: isDarkMode ? 'rgba(23, 18, 38, 0.6)' : 'rgba(255, 255, 255, 0.85)',
          },
          text: {
            primary: isDarkMode ? '#f8fafc' : '#0f172a',
            secondary: isDarkMode ? '#94a3b8' : '#475569',
          },
          divider: isDarkMode ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.08)',
        },
        typography: {
          fontFamily: "'Inter', sans-serif",
          h1: { fontWeight: 800 },
          h2: { fontWeight: 700 },
          h3: { fontWeight: 700 },
          h4: { fontWeight: 600 },
          h5: { fontWeight: 600 },
          h6: { fontWeight: 600 },
          subtitle1: { fontWeight: 500 },
          button: { textTransform: 'none', fontWeight: 600 },
        },
        shape: {
          borderRadius: 16,
        },
        components: {
          MuiCssBaseline: {
            styleOverrides: {
              body: {
                transition: 'background-color 0.3s ease',
              },
            },
          },
          MuiPaper: {
            styleOverrides: {
              root: {
                backgroundImage: 'none',
                boxShadow: isDarkMode 
                  ? '0 4px 20px 0 rgba(0, 0, 0, 0.3)' 
                  : '0 4px 20px 0 rgba(0, 0, 0, 0.05)',
                border: isDarkMode 
                  ? '1px solid rgba(255, 255, 255, 0.06)' 
                  : '1px solid rgba(0, 0, 0, 0.04)',
                backdropFilter: 'blur(12px)',
              },
            },
          },
          MuiButton: {
            styleOverrides: {
              root: {
                borderRadius: 12,
                padding: '8px 16px',
                transition: 'all 0.2s ease-in-out',
                '&:hover': {
                  transform: 'translateY(-1px)',
                  boxShadow: isDarkMode 
                    ? '0 4px 12px rgba(139, 92, 246, 0.3)' 
                    : '0 4px 12px rgba(139, 92, 246, 0.15)',
                },
              },
            },
          },
          MuiTextField: {
            styleOverrides: {
              root: {
                '& .MuiOutlinedInput-root': {
                  borderRadius: 12,
                  backgroundColor: isDarkMode ? 'rgba(255, 255, 255, 0.02)' : 'rgba(0, 0, 0, 0.01)',
                  transition: 'all 0.2s',
                  '&:hover': {
                    backgroundColor: isDarkMode ? 'rgba(255, 255, 255, 0.04)' : 'rgba(0, 0, 0, 0.02)',
                  },
                },
              },
            },
          },
        },
      }),
    [isDarkMode]
  );

  return (
    <ThemeModeContext.Provider value={{ toggleThemeMode, isDarkMode, toggleAiPanel, isAiOpen }}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </ThemeModeContext.Provider>
  );
};
