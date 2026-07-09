import React from 'react';
import { Box, Toolbar, Container } from '@mui/material';
import Navbar from './Navbar';
import Sidebar from './Sidebar';
import AIChatPanel from './AIChatPanel';
import { useThemeMode } from '../../context/ThemeContext';

const Layout = ({ children }) => {
  const { isAiOpen } = useThemeMode();

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      <Navbar />
      <Sidebar />
      <Box 
        component="main" 
        sx={{ 
          flexGrow: 1, 
          p: 3, 
          width: { 
            xs: '100%',
            sm: `calc(100% - 240px)`, 
            md: isAiOpen 
              ? `calc(100% - 240px - 380px)` 
              : `calc(100% - 240px)` 
          },
          transition: 'width 0.2s ease-in-out',
        }}
      >
        <Toolbar variant="dense" />
        <Container maxWidth="xl" sx={{ mt: 2, mb: 4 }}>
          {children}
        </Container>
      </Box>
      {isAiOpen && (
        <Box 
          sx={{ 
            height: '100vh', 
            position: 'sticky', 
            top: 0, 
            pt: '48px', // dense navbar offset
            display: { xs: 'none', md: 'block' }
          }}
        >
          <AIChatPanel />
        </Box>
      )}
    </Box>
  );
};

export default Layout;
