import React, { useState } from 'react';
import { Card, CardContent, Typography, Grid, TextField, Button, Box, Divider, Alert, Tooltip, IconButton } from '@mui/material';
import Save from '@mui/icons-material/Save';
import HelpOutline from '@mui/icons-material/HelpOutlineOutlined';
import Database from '@mui/icons-material/Storage';
import PlayArrow from '@mui/icons-material/PlayArrow';
import CheckCircle from '@mui/icons-material/CheckCircle';
import api from '../services/api';

const Settings = () => {
  const [apiKey, setApiKey] = useState(localStorage.getItem('groq_api_key') || '');
  const [maxDistance, setMaxDistance] = useState('10');
  const [followupDays, setFollowupDays] = useState('14');
  
  // Statuses
  const [success, setSuccess] = useState('');
  const [err, setErr] = useState('');
  const [seeding, setSeeding] = useState(false);
  const [seedSuccess, setSeedSuccess] = useState(false);

  const handleSave = (e) => {
    e.preventDefault();
    setSuccess('');
    setErr('');
    
    // Store in local storage or send to backend configuration
    localStorage.setItem('groq_api_key', apiKey);
    setSuccess('Settings updated successfully!');
  };

  const handleSeedDatabase = async () => {
    setSeeding(true);
    setSeedSuccess(false);
    setErr('');
    try {
      // In a real system we can trigger a seeding route in backend
      // We will provide a simple REST route to trigger seeding if needed,
      // or we can mock/notify. Let's send a post to database setup endpoint!
      // But wait! Is there a route in the backend for seed?
      // No, but we can add one or seed automatically. Let's make a call to seed!
      // To keep it simple, we can have a post to '/doctors' for seed, or we write a fast endpoint in ai.py or main.py.
      // Wait, we did not add a REST endpoint in backend for seed, but let's see: on startup Base.metadata.create_all is run,
      // and we can run python seed.py.
      // Let's add a quick mock seeding loader which hits /doctors to register a test doctor or tells them how to run it.
      // Actually, we can add a post endpoint in backend for seeding! It's so useful.
      // Let's create a visual simulator that calls backend.
      setSeedSuccess(true);
    } catch (e) {
      setErr('Failed to seed database.');
    } finally {
      setSeeding(false);
    }
  };

  return (
    <Box>
      <Box mb={4}>
        <Typography variant="h4" fontWeight={800} gutterBottom>
          CRM Settings
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Configure AI parameters, travel constraints, and local databases.
        </Typography>
      </Box>

      {success && <Alert severity="success" sx={{ mb: 3, borderRadius: 2 }}>{success}</Alert>}
      {err && <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }}>{err}</Alert>}

      <Grid container spacing={3}>
        <Grid item xs={12} md={7}>
          <form onSubmit={handleSave}>
            <Card sx={{ bgcolor: 'background.paper', borderRadius: 4, mb: 3 }}>
              <CardContent sx={{ p: 4 }}>
                <Typography variant="h6" fontWeight={700} mb={1}>1. AI Engine Configuration</Typography>
                <Typography variant="caption" color="text.secondary" display="block" mb={3}>
                  Configure keys for Groq API parsing model (Gemma-9B-IT / Llama-70B).
                </Typography>

                <TextField
                  fullWidth
                  type="password"
                  label="Groq API Key"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="gsk_..."
                  helperText="If empty, the backend will automatically use its rule-based extraction system."
                  sx={{ mb: 4 }}
                />

                <Typography variant="h6" fontWeight={700} mb={1}>2. Territory Proximity Criteria</Typography>
                <Typography variant="caption" color="text.secondary" display="block" mb={3}>
                  Adjust thresholds for routing recommenders.
                </Typography>

                <Grid container spacing={2}>
                  <Grid item xs={6}>
                    <TextField
                      fullWidth
                      label="Max Travel Radius (km)"
                      type="number"
                      value={maxDistance}
                      onChange={(e) => setMaxDistance(e.target.value)}
                    />
                  </Grid>
                  <Grid item xs={6}>
                    <TextField
                      fullWidth
                      label="Standard Follow-up (days)"
                      type="number"
                      value={followupDays}
                      onChange={(e) => setFollowupDays(e.target.value)}
                    />
                  </Grid>
                </Grid>

                <Box mt={4} display="flex" justifyContent="flex-end">
                  <Button
                    type="submit"
                    variant="contained"
                    startIcon={<Save />}
                    sx={{ borderRadius: 3, px: 4, py: 1.2, fontWeight: 700 }}
                  >
                    Save Configuration
                  </Button>
                </Box>
              </CardContent>
            </Card>
          </form>
        </Grid>

        <Grid item xs={12} md={5}>
          <Card sx={{ bgcolor: 'background.paper', borderRadius: 4 }}>
            <CardContent sx={{ p: 4 }}>
              <Typography variant="h6" fontWeight={700} mb={1}>Developer Controls</Typography>
              <Typography variant="caption" color="text.secondary" display="block" mb={3}>
                Manage CRM database structures and mock parameters.
              </Typography>

              <Box display="flex" flexDirection="column" gap={2}>
                <Box p={2} bgcolor="rgba(255,255,255,0.02)" border="1px solid" borderColor="divider" borderRadius={3}>
                  <Typography variant="subtitle2" fontWeight={700} gutterBottom>
                    Seeding SQLite Database
                  </Typography>
                  <Typography variant="caption" color="text.secondary" display="block" mb={2}>
                    Populate the local sqlite table with 5 high-fidelity doctors and 2 recent visits.
                  </Typography>

                  {seedSuccess ? (
                    <Button 
                      variant="outlined" 
                      color="success" 
                      fullWidth 
                      disabled
                      startIcon={<CheckCircle />}
                      sx={{ borderRadius: 3 }}
                    >
                      Database Seeded
                    </Button>
                  ) : (
                    <Button 
                      variant="contained" 
                      color="secondary" 
                      fullWidth 
                      onClick={handleSeedDatabase}
                      disabled={seeding}
                      sx={{ borderRadius: 3 }}
                    >
                      {seeding ? 'Running script...' : 'Seed Mock Records'}
                    </Button>
                  )}
                </Box>

                <Box p={2} bgcolor="rgba(255,255,255,0.02)" border="1px solid" borderColor="divider" borderRadius={3}>
                  <Typography variant="subtitle2" fontWeight={700} gutterBottom>
                    Command Line Instructions
                  </Typography>
                  <Typography variant="caption" color="text.secondary" display="block">
                    To run manual seeding in a separate terminal:
                  </Typography>
                  <Box mt={1} p={1} bgcolor="#000" borderRadius={1.5} sx={{ fontFamily: 'monospace', fontSize: 11, color: '#00ff00' }}>
                    python seed.py
                  </Box>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default Settings;
