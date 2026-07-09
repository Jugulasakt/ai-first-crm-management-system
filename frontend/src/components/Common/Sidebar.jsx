import React from 'react';
import { Drawer, List, ListItem, ListItemButton, ListItemIcon, ListItemText, Toolbar, Box, Divider } from '@mui/material';
import Dashboard from '@mui/icons-material/Dashboard';
import People from '@mui/icons-material/People';
import History from '@mui/icons-material/History';
import Chat from '@mui/icons-material/Chat';
import BarChart from '@mui/icons-material/BarChart';
import Settings from '@mui/icons-material/Settings';
import AddCircleOutline from '@mui/icons-material/AddCircleOutlined';
import { useLocation, useNavigate } from 'react-router-dom';

const drawerWidth = 240;

const Sidebar = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const menuItems = [
    { text: 'Dashboard', icon: <Dashboard />, path: '/dashboard' },
    { text: 'Doctor List', icon: <People />, path: '/doctors' },
    { text: 'Interaction Logs', icon: <History />, path: '/interactions' },
    { text: 'Log HCP Interaction', icon: <AddCircleOutline />, path: '/interactions/create', glow: true },
    { text: 'Analytics Insight', icon: <BarChart />, path: '/analytics' },
    { text: 'Settings config', icon: <Settings />, path: '/settings' },
  ];

  return (
    <Drawer
      variant="permanent"
      sx={{
        width: drawerWidth,
        flexShrink: 0,
        [`& .MuiDrawer-paper`]: { 
          width: drawerWidth, 
          boxSizing: 'border-box',
          bgcolor: 'background.paper',
          borderRight: '1px solid',
          borderColor: 'divider',
          backdropFilter: 'blur(16px)'
        },
      }}
    >
      <Toolbar variant="dense" />
      <Box sx={{ overflow: 'auto', mt: 2 }}>
        <List>
          {menuItems.map((item) => {
            const isActive = location.pathname === item.path || (item.path !== '/' && location.pathname.startsWith(item.path + '/'));
            return (
              <ListItem key={item.text} disablePadding sx={{ px: 1.5, py: 0.5 }}>
                <ListItemButton
                  onClick={() => navigate(item.path)}
                  sx={{
                    borderRadius: 3,
                    bgcolor: isActive ? 'primary.main' : 'transparent',
                    color: isActive ? 'primary.contrastText' : 'text.primary',
                    '&:hover': {
                      bgcolor: isActive ? 'primary.dark' : 'rgba(255, 255, 255, 0.04)',
                    },
                    border: item.glow && !isActive ? '1px dashed' : 'none',
                    borderColor: 'secondary.main',
                    boxShadow: item.glow && !isActive ? '0 0 8px rgba(34, 211, 238, 0.2)' : 'none',
                    transition: 'all 0.2s',
                  }}
                >
                  <ListItemIcon sx={{ color: isActive ? 'primary.contrastText' : 'primary.main', minWidth: 40 }}>
                    {item.icon}
                  </ListItemIcon>
                  <ListItemText 
                    primary={item.text} 
                    primaryTypographyProps={{ fontSize: 14, fontWeight: isActive ? 700 : 500 }} 
                  />
                </ListItemButton>
              </ListItem>
            );
          })}
        </List>
      </Box>
    </Drawer>
  );
};

export default Sidebar;
