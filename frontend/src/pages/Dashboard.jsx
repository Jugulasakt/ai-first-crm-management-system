import React, { useEffect, useState } from 'react';
import { Grid, Card, CardContent, Typography, Button, Box, List, ListItem, ListItemText, ListItemSecondaryAction, Chip, Avatar, LinearProgress, Divider, CircularProgress } from '@mui/material';
import LocalActivity from '@mui/icons-material/LocalActivity';
import People from '@mui/icons-material/People';
import Chat from '@mui/icons-material/Chat';
import DirectionsWalk from '@mui/icons-material/DirectionsWalk';
import Star from '@mui/icons-material/Star';
import History from '@mui/icons-material/History';
import BarChart from '@mui/icons-material/BarChart';
import Warning from '@mui/icons-material/Warning';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

const Dashboard = () => {
  const navigate = useNavigate();
  const [analytics, setAnalytics] = useState(null);
  const [recs, setRecs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState(null);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        const [analRes, recsRes] = await Promise.all([
          api.get('/ai/analytics'),
          api.get('/doctors/recommendations?limit=3')
        ]);
        setAnalytics(analRes.data);
        setRecs(recsRes.data);
      } catch (e) {
        setErr('Could not retrieve dashboard statistics. Ensure your server is running.');
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
        <CircularProgress size={50} color="primary" />
      </Box>
    );
  }

  const kpis = analytics?.kpis || { total_doctors: 0, total_interactions: 0, positive_sentiment_rate: 0 };
  const sentiments = analytics?.sentiments || { Positive: 0, Neutral: 0, Negative: 0 };

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={4}>
        <Box>
          <Typography variant="h4" fontWeight={800} gutterBottom>
            Welcome, Field Representative
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Here are your visit metrics, doctor recommendations, and recent logs.
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<Chat />}
          onClick={() => navigate('/interactions/create')}
          sx={{
            background: 'linear-gradient(90deg, #a78bfa 0%, #22d3ee 100%)',
            color: '#0f0c1b',
            fontWeight: 700,
            borderRadius: 3,
            px: 3,
            py: 1.2
          }}
        >
          Log New Interaction
        </Button>
      </Box>

      {err && (
        <Card sx={{ bgcolor: 'rgba(239, 68, 68, 0.1)', borderColor: 'rgba(239, 68, 68, 0.2)', mb: 3 }}>
          <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Warning color="error" />
            <Typography variant="body2">{err}</Typography>
          </CardContent>
        </Card>
      )}

      {/* KPI Cards */}
      <Grid container spacing={3} mb={4}>
        <Grid item xs={12} sm={4}>
          <Card sx={{ bgcolor: 'background.paper', borderRadius: 4 }}>
            <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Avatar sx={{ bgcolor: 'rgba(167, 139, 250, 0.1)', color: 'primary.main', width: 56, height: 56 }}>
                <People fontSize="large" />
              </Avatar>
              <Box>
                <Typography variant="h3" fontWeight={800}>
                  {kpis.total_doctors}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Target HCPs (Doctors)
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} sm={4}>
          <Card sx={{ bgcolor: 'background.paper', borderRadius: 4 }}>
            <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Avatar sx={{ bgcolor: 'rgba(34, 211, 238, 0.1)', color: 'secondary.main', width: 56, height: 56 }}>
                <History fontSize="large" />
              </Avatar>
              <Box>
                <Typography variant="h3" fontWeight={800}>
                  {kpis.total_interactions}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Logged Visit Interactions
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={4}>
          <Card sx={{ bgcolor: 'background.paper', borderRadius: 4 }}>
            <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Avatar sx={{ bgcolor: 'rgba(74, 222, 128, 0.1)', color: '#4ade80', width: 56, height: 56 }}>
                <BarChart fontSize="large" />
              </Avatar>
              <Box>
                <Typography variant="h3" fontWeight={800}>
                  {kpis.positive_sentiment_rate}%
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Positive Sentiment Index
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Grid container spacing={3}>
        {/* Recommended Doctors Panel */}
        <Grid item xs={12} md={7}>
          <Card sx={{ bgcolor: 'background.paper', borderRadius: 4, height: '100%' }}>
            <CardContent>
              <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                <Typography variant="h6" fontWeight={700} display="flex" alignItems="center" gap={1}>
                  <Star color="warning" /> Recommended Doctor Visits
                </Typography>
                <Button onClick={() => navigate('/doctors')} size="small">
                  View All
                </Button>
              </Box>
              <Divider sx={{ mb: 2 }} />

              <List>
                {recs.map((rec) => (
                  <Card key={rec.doctor.id} sx={{ mb: 2, bgcolor: 'rgba(255, 255, 255, 0.02)', border: '1px solid rgba(255, 255, 255, 0.04)' }}>
                    <CardContent sx={{ py: '12px !important' }}>
                      <Grid container alignItems="center" spacing={1}>
                        <Grid item xs={8}>
                          <Typography variant="subtitle1" fontWeight={700}>
                            Dr. {rec.doctor.name}
                          </Typography>
                          <Typography variant="caption" color="text.secondary" display="block">
                            {rec.doctor.specialization} • {rec.doctor.hospital}
                          </Typography>
                          <Typography variant="body2" sx={{ mt: 1, fontSize: 13 }} color="text.secondary">
                            {rec.recommendation_reason}
                          </Typography>
                        </Grid>
                        
                        <Grid item xs={4} textAlign="right">
                          <Box display="flex" flexDirection="column" alignItems="flex-end" gap={0.5}>
                            <Chip 
                              label={`${rec.doctor.distance_from_rep} km`} 
                              size="small" 
                              icon={<DirectionsWalk />}
                              color="secondary"
                              variant="outlined"
                            />
                            <Typography variant="caption" fontWeight={600} color="primary.main">
                              Score: {rec.doctor.potential_score}
                            </Typography>
                            <Button 
                              size="small" 
                              variant="text" 
                              onClick={() => navigate(`/doctors/${rec.doctor.id}`)}
                              sx={{ mt: 0.5 }}
                            >
                              Details
                            </Button>
                          </Box>
                        </Grid>
                      </Grid>
                    </CardContent>
                  </Card>
                ))}
                {recs.length === 0 && (
                  <Typography variant="body2" color="text.secondary" textAlign="center" py={4}>
                    No recommendations available. Please seed database.
                  </Typography>
                )}
              </List>
            </CardContent>
          </Card>
        </Grid>

        {/* Territory Proximity Mapping Sandbox */}
        <Grid item xs={12} md={5}>
          <Card sx={{ bgcolor: 'background.paper', borderRadius: 4, height: '100%' }}>
            <CardContent>
              <Typography variant="h6" fontWeight={700} display="flex" alignItems="center" gap={1} mb={2}>
                <DirectionsWalk color="secondary" /> Proximity Route Planner
              </Typography>
              <Divider sx={{ mb: 2 }} />

              <Box 
                height={260} 
                borderRadius={3} 
                sx={{ 
                  background: 'linear-gradient(225deg, #110c22 0%, #08060c 100%)',
                  border: '1px solid rgba(255,255,255,0.06)',
                  position: 'relative',
                  overflow: 'hidden',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                {/* Visual Simulation of Map pins */}
                <Box sx={{ position: 'absolute', top: '20%', left: '30%', width: 12, height: 12, borderRadius: '50%', bgcolor: 'primary.main', boxShadow: '0 0 10px #a78bfa' }} />
                <Box sx={{ position: 'absolute', top: '70%', left: '80%', width: 12, height: 12, borderRadius: '50%', bgcolor: 'secondary.main', boxShadow: '0 0 10px #22d3ee' }} />
                <Box sx={{ position: 'absolute', top: '45%', left: '50%', width: 14, height: 14, borderRadius: '50%', bgcolor: '#4ade80', boxShadow: '0 0 10px #4ade80' }}>
                  <Typography variant="caption" sx={{ position: 'absolute', bottom: 15, left: -25, whiteSpace: 'nowrap', fontWeight: 700, color: '#4ade80' }}>You (Rep)</Typography>
                </Box>

                {/* SVG Route lines */}
                <svg style={{ position: 'absolute', width: '100%', height: '100%' }}>
                  <line x1="50%" y1="45%" x2="30%" y2="20%" style={{ stroke: 'rgba(167, 139, 250, 0.4)', strokeWidth: 2, strokeDasharray: '4' }} />
                  <line x1="50%" y1="45%" x2="80%" y2="70%" style={{ stroke: 'rgba(34, 211, 238, 0.4)', strokeWidth: 2, strokeDasharray: '4' }} />
                </svg>

                <Box textAlign="center" sx={{ backdropFilter: 'blur(2px)', p: 2 }}>
                  <Typography variant="body2" fontWeight={700}>Visual Route Mapping Simulation</Typography>
                  <Typography variant="caption" color="text.secondary">Dr. Kumar is located 1.2 km away. Nearest HCP Priority.</Typography>
                </Box>
              </Box>

              <Box mt={3}>
                <Typography variant="body2" fontWeight={600} gutterBottom>
                  Route Potential Index:
                </Typography>
                <LinearProgress variant="determinate" value={82} color="secondary" sx={{ height: 8, borderRadius: 4 }} />
                <Box display="flex" justifyContent="space-between" mt={0.5}>
                  <Typography variant="caption" color="text.secondary">Efficiency: 82%</Typography>
                  <Typography variant="caption" color="text.secondary">Optimal Visits: 4</Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default Dashboard;
