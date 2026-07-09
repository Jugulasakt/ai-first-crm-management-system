import React from 'react';
import { AppBar, Toolbar, Typography, IconButton, Box, Avatar, Tooltip } from '@mui/material';
import LightMode from '@mui/icons-material/LightMode';
import DarkMode from '@mui/icons-material/DarkMode';
import Logout from '@mui/icons-material/Logout';
import Settings from '@mui/icons-material/Settings';
import ChatBubbleOutline from '@mui/icons-material/ChatBubbleOutlined';
import Assistant from '@mui/icons-material/Assistant';
import { useThemeMode } from '../../context/ThemeContext';
import { useDispatch, useSelector } from 'react-redux';
import { logout } from '../../store/authSlice';
import { useNavigate } from 'react-router-dom';

const Navbar = () => {
  const { isDarkMode, toggleThemeMode, toggleAiPanel, isAiOpen } = useThemeMode();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);

  const handleLogout = () => {
    dispatch(logout());
    window.location.reload();
  };

  return (
    <AppBar position="fixed" sx={{ zIndex: (theme) => theme.zIndex.drawer + 1, bgcolor: 'background.paper', backdropFilter: 'blur(16px)', borderBottom: '1px solid', borderColor: 'divider', boxShadow: 'none' }}>
      <Toolbar variant="dense" sx={{ minHeight: '48px !important' }}>
        <Typography variant="h6" sx={{ flexGrow: 1, fontSize: 18, fontWeight: 800, background: 'linear-gradient(90deg, #a78bfa 0%, #22d3ee 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', display: 'flex', alignItems: 'center', gap: 1 }}>
          <ChatBubbleOutline color="primary" /> AI-First CRM HCP
        </Typography>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'nowrap' }}>
          <Tooltip title="Toggle Theme">
            <IconButton onClick={toggleThemeMode} color="inherit">
              {isDarkMode ? <LightMode color="warning" /> : <DarkMode color="action" />}
            </IconButton>
          </Tooltip>

          <Tooltip title="Toggle AI Assistant">
            <IconButton onClick={toggleAiPanel} color={isAiOpen ? "primary" : "inherit"}>
              <Assistant />
            </IconButton>
          </Tooltip>

          <Tooltip title="Settings">
            <IconButton onClick={() => navigate('/settings')} color="inherit">
              <Settings />
            </IconButton>
          </Tooltip>

          {user && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, ml: 1, flexWrap: 'nowrap' }}>
              <Box sx={{ display: { xs: 'none', sm: 'block' }, textAlign: 'right' }}>
                <Typography variant="body2" fontWeight={600}>
                  {user.full_name || user.username}
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                  Representative
                </Typography>
              </Box>
              <Avatar sx={{ bgcolor: 'primary.main', width: 36, height: 36, fontWeight: 700 }}>
                {(user.full_name || user.username).charAt(0).toUpperCase()}
              </Avatar>
            </Box>
          )}
        </Box>
      </Toolbar>
    </AppBar>
  );
};

export default Navbar;
