import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, CardContent, Typography, Grid, Button, Box, Chip, Avatar, Divider, Table, TableBody, TableCell, TableHead, TableRow, LinearProgress, CircularProgress } from '@mui/material';
import ArrowBack from '@mui/icons-material/ArrowBack';
import Chat from '@mui/icons-material/Chat';
import LocalHospital from '@mui/icons-material/LocalHospital';
import Assignment from '@mui/icons-material/Assignment';
import DirectionsWalk from '@mui/icons-material/DirectionsWalk';
import CalendarToday from '@mui/icons-material/CalendarToday';
import Feedback from '@mui/icons-material/Feedback';
import api from '../services/api';

const DoctorDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [doc, setDoc] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDetails = async () => {
      try {
        setLoading(true);
        const [docRes, logsRes] = await Promise.all([
          api.get(`/doctors/${id}`),
          api.get(`/interactions?doctor_id=${id}`)
        ]);
        setDoc(docRes.data);
        setLogs(logsRes.data);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchDetails();
  }, [id]);

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="50vh">
        <CircularProgress />
      </Box>
    );
  }

  if (!doc) {
    return (
      <Box textAlign="center" py={6}>
        <Typography color="error">HCP Profile not found.</Typography>
        <Button startIcon={<ArrowBack />} onClick={() => navigate('/doctors')} sx={{ mt: 2 }}>Back to List</Button>
      </Box>
    );
  }

  return (
    <Box>
      <Box display="flex" alignItems="center" gap={2} mb={4}>
        <Button startIcon={<ArrowBack />} onClick={() => navigate('/doctors')} variant="outlined" sx={{ borderRadius: 3 }}>
          Back
        </Button>
        <Typography variant="h4" fontWeight={800}>
          Dr. {doc.name}
        </Typography>
        <Chip label={doc.priority} color={doc.priority === 'High' ? 'error' : 'warning'} size="small" />
      </Box>

      <Grid container spacing={3}>
        {/* Profile Card */}
        <Grid item xs={12} md={4}>
          <Card sx={{ bgcolor: 'background.paper', borderRadius: 4, mb: 3 }}>
            <CardContent sx={{ textAlign: 'center', p: 4 }}>
              <Avatar sx={{ width: 80, height: 80, mx: 'auto', mb: 2, bgcolor: 'primary.main', fontSize: 32, fontWeight: 700 }}>
                {doc.name.charAt(0)}
              </Avatar>
              <Typography variant="h5" fontWeight={700} gutterBottom>
                Dr. {doc.name}
              </Typography>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                {doc.specialization}
              </Typography>
              <Typography variant="body2" color="text.secondary" display="flex" alignItems="center" justifyContent="center" gap={0.5} mb={3}>
                <LocalHospital fontSize="small" /> {doc.hospital}
              </Typography>

              <Divider sx={{ my: 2 }} />

              <Box textAlign="left">
                <Typography variant="subtitle2" color="text.secondary" gutterBottom>Prescription Potential:</Typography>
                <Box display="flex" alignItems="center" gap={1.5} mb={2}>
                  <LinearProgress variant="determinate" value={doc.potential_score} sx={{ flexGrow: 1, height: 8, borderRadius: 4 }} color="primary" />
                  <Typography variant="body2" fontWeight={700}>{doc.potential_score}%</Typography>
                </Box>

                <Box display="flex" justifyContent="space-between" mb={1.5}>
                  <Typography variant="body2" color="text.secondary" display="flex" alignItems="center" gap={0.5}>
                    <DirectionsWalk fontSize="small" /> Proximity Distance:
                  </Typography>
                  <Typography variant="body2" fontWeight={600}>{doc.distance_from_rep} km</Typography>
                </Box>

                <Box display="flex" justifyContent="space-between" mb={1.5}>
                  <Typography variant="body2" color="text.secondary" display="flex" alignItems="center" gap={0.5}>
                    <CalendarToday fontSize="small" /> Last Visit:
                  </Typography>
                  <Typography variant="body2" fontWeight={600}>
                    {doc.last_meeting_date ? new Date(doc.last_meeting_date).toLocaleDateString() : 'Never Visited'}
                  </Typography>
                </Box>
              </Box>

              <Button
                fullWidth
                variant="contained"
                startIcon={<Chat />}
                onClick={() => navigate('/chat')}
                sx={{ mt: 3, borderRadius: 3, fontWeight: 700 }}
              >
                Log Visit Chat
              </Button>
            </CardContent>
          </Card>
        </Grid>

        {/* Interaction Log History Grid */}
        <Grid item xs={12} md={8}>
          <Card sx={{ bgcolor: 'background.paper', borderRadius: 4, mb: 3 }}>
            <CardContent>
              <Typography variant="h6" fontWeight={700} mb={2} display="flex" alignItems="center" gap={1}>
                <Assignment color="primary" /> Interaction History
              </Typography>
              <Divider sx={{ mb: 2 }} />

              <TableContainer sx={{ maxHeight: 400 }}>
                <Table stickyHeader>
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 700 }}>Meeting Date</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Purpose</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Sentiment</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Products</TableCell>
                      <TableCell sx={{ fontWeight: 700 }} align="right">Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {logs.map((log) => {
                      let prods = [];
                      try {
                        prods = typeof log.products_discussed === 'string' ? JSON.parse(log.products_discussed) : log.products_discussed;
                      } catch (e) {
                        prods = log.products_discussed || [];
                      }
                      return (
                        <TableRow key={log.id} hover>
                          <TableCell>{new Date(log.meeting_date).toLocaleDateString()}</TableCell>
                          <TableCell>{log.purpose}</TableCell>
                          <TableCell>
                            <Chip
                              label={log.doctor_sentiment}
                              size="small"
                              color={log.doctor_sentiment === 'Positive' ? 'success' : log.doctor_sentiment === 'Negative' ? 'error' : 'default'}
                            />
                          </TableCell>
                          <TableCell>
                            {prods.map((p) => (
                              <Chip key={p} label={p} size="small" variant="outlined" sx={{ mr: 0.5 }} />
                            ))}
                          </TableCell>
                          <TableCell align="right">
                            <Button size="small" onClick={() => navigate('/interactions')}>
                              View
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                    {logs.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={5} align="center" sx={{ py: 6 }}>
                          <Typography color="text.secondary">No interaction logs logged for this doctor yet.</Typography>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            </CardContent>
          </Card>

          {/* Feedback Insights summary card */}
          {logs.length > 0 && (
            <Card sx={{ bgcolor: 'background.paper', borderRadius: 4 }}>
              <CardContent>
                <Typography variant="h6" fontWeight={700} mb={2} display="flex" alignItems="center" gap={1}>
                  <Feedback color="secondary" /> Clinical Feedback Insights
                </Typography>
                <Divider sx={{ mb: 2 }} />
                <Typography variant="body2" color="text.secondary">
                  Last Feedback received on {new Date(logs[0].meeting_date).toLocaleDateString()}:
                </Typography>
                <Typography variant="body1" fontWeight={500} sx={{ mt: 1, italic: true }}>
                  "{logs[0].doctor_feedback || 'No specific clinical feedback recorded.'}"
                </Typography>
              </CardContent>
            </Card>
          )}
        </Grid>
      </Grid>
    </Box>
  );
};

export default DoctorDetails;
