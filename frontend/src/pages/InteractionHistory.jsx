import React, { useEffect, useState } from 'react';
import { Card, CardContent, Typography, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, Chip, Button, Dialog, DialogTitle, DialogContent, DialogActions, Box, Grid, Divider, TextField, Alert, List, ListItem, ListItemText, CircularProgress } from '@mui/material';
import History from '@mui/icons-material/History';
import Assignment from '@mui/icons-material/Assignment';
import Edit from '@mui/icons-material/Edit';
import CheckCircle from '@mui/icons-material/CheckCircle';
import Warning from '@mui/icons-material/Warning';
import Message from '@mui/icons-material/Message';
import api from '../services/api';

const InteractionHistory = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Dialog state
  const [selectedLog, setSelectedLog] = useState(null);
  const [open, setOpen] = useState(false);
  const [editMode, setEditMode] = useState(false);
  
  // Edit form states
  const [feedback, setFeedback] = useState('');
  const [sentiment, setSentiment] = useState('Neutral');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const res = await api.get('/interactions');
      setLogs(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  const handleOpenDetail = (log) => {
    setSelectedLog(log);
    setFeedback(log.doctor_feedback || '');
    setSentiment(log.doctor_sentiment || 'Neutral');
    setNotes(log.representative_notes || '');
    setEditMode(false);
    setErr('');
    setOpen(true);
  };

  const handleUpdate = async () => {
    setSaving(true);
    setErr('');
    try {
      const payload = {
        doctor_feedback: feedback,
        doctor_sentiment: sentiment,
        representative_notes: notes
      };
      const res = await api.put(`/interactions/${selectedLog.id}`, payload);
      
      // Update state list
      const updatedLogs = logs.map(l => l.id === res.data.id ? res.data : l);
      setLogs(updatedLogs);
      setSelectedLog(res.data);
      setEditMode(false);
    } catch (e) {
      setErr(e.response?.data?.detail || 'Failed to update visit log.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box>
      <Box mb={4}>
        <Typography variant="h4" fontWeight={800} gutterBottom>
          Interaction Logs
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Track clinical interactions, follow-ups, prescription potential, and history audits.
        </Typography>
      </Box>

      {loading ? (
        <Box display="flex" justifyContent="center" py={8}>
          <CircularProgress />
        </Box>
      ) : (
        <TableContainer component={Paper} sx={{ bgcolor: 'background.paper', borderRadius: 4 }}>
          <Table>
            <TableHead sx={{ bgcolor: 'rgba(255, 255, 255, 0.02)' }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 700 }}>Log ID</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Visit Date</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Purpose</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Products</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Sentiment</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="center">Follow Up Date</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="right">Action</TableCell>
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
                    <TableCell sx={{ fontWeight: 700 }}>#{log.id}</TableCell>
                    <TableCell>{new Date(log.meeting_date).toLocaleDateString()}</TableCell>
                    <TableCell>{log.purpose}</TableCell>
                    <TableCell>
                      {prods.map((p) => (
                        <Chip key={p} label={p} size="small" variant="outlined" sx={{ mr: 0.5 }} />
                      ))}
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={log.doctor_sentiment}
                        size="small"
                        color={log.doctor_sentiment === 'Positive' ? 'success' : log.doctor_sentiment === 'Negative' ? 'error' : 'default'}
                      />
                    </TableCell>
                    <TableCell align="center">
                      {log.next_follow_up_date ? new Date(log.next_follow_up_date).toLocaleDateString() : 'N/A'}
                    </TableCell>
                    <TableCell align="right">
                      <Button variant="text" onClick={() => handleOpenDetail(log)}>
                        View Details
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
              {logs.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 6 }}>
                    <Typography color="text.secondary">No interactions logged yet.</Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* Details & Edit Dialog */}
      {selectedLog && (
        <Dialog open={open} onClose={() => setOpen(false)} maxWidth="md" fullWidth>
          <DialogTitle sx={{ fontWeight: 800, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>Interaction visit log detail: #{selectedLog.id}</span>
            <Chip label={selectedLog.status} color="primary" variant="outlined" />
          </DialogTitle>
          <DialogContent dividers>
            {err && <Alert severity="error" sx={{ mb: 3 }}>{err}</Alert>}
            
            <Grid container spacing={3}>
              <Grid item xs={12} md={7}>
                <Typography variant="h6" fontWeight={700} mb={1.5} display="flex" alignItems="center" gap={1}>
                  <Assignment color="primary" /> Visit Parameters
                </Typography>
                
                <Grid container spacing={2} mb={3}>
                  <Grid item xs={6}>
                    <Typography variant="caption" color="text.secondary">Meeting Date/Time</Typography>
                    <Typography variant="body2" fontWeight={600}>
                      {new Date(selectedLog.meeting_date).toLocaleDateString()} {selectedLog.meeting_time || ''}
                    </Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography variant="caption" color="text.secondary">Location</Typography>
                    <Typography variant="body2" fontWeight={600}>{selectedLog.location || 'N/A'}</Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography variant="caption" color="text.secondary">Purpose</Typography>
                    <Typography variant="body2" fontWeight={600}>{selectedLog.purpose || 'N/A'}</Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography variant="caption" color="text.secondary">Prescription Potential</Typography>
                    <Typography variant="body2" fontWeight={600}>{selectedLog.prescription_potential || 'Medium'}</Typography>
                  </Grid>
                </Grid>

                <Divider sx={{ my: 2 }} />

                {editMode ? (
                  <Box display="flex" flexDirection="column" gap={2}>
                    <Typography variant="subtitle2" fontWeight={700}>Edit Interactive Feedback Fields</Typography>
                    <TextField
                      select
                      fullWidth
                      label="Doctor Sentiment"
                      value={sentiment}
                      onChange={(e) => setSentiment(e.target.value)}
                      SelectProps={{ native: true }}
                    >
                      <option value="Positive">Positive</option>
                      <option value="Neutral">Neutral</option>
                      <option value="Negative">Negative</option>
                    </TextField>
                    <TextField
                      fullWidth
                      multiline
                      rows={3}
                      label="Doctor Feedback"
                      value={feedback}
                      onChange={(e) => setFeedback(e.target.value)}
                    />
                    <TextField
                      fullWidth
                      multiline
                      rows={2}
                      label="Representative Notes"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                    />
                  </Box>
                ) : (
                  <Box>
                    <Typography variant="subtitle2" color="text.secondary" gutterBottom>Doctor Feedback:</Typography>
                    <Typography variant="body1" sx={{ mb: 2, bgcolor: 'rgba(255,255,255,0.02)', p: 2, borderRadius: 2, border: '1px solid rgba(255,255,255,0.04)' }}>
                      {selectedLog.doctor_feedback || 'No feedback recorded.'}
                    </Typography>

                    <Typography variant="subtitle2" color="text.secondary" gutterBottom>Meeting Summary (AI Compiled):</Typography>
                    <Typography variant="body2" sx={{ mb: 2, bgcolor: 'rgba(255,255,255,0.01)', p: 2, borderRadius: 2 }}>
                      {selectedLog.meeting_summary || 'N/A'}
                    </Typography>

                    <Typography variant="subtitle2" color="text.secondary" gutterBottom>Action Items:</Typography>
                    <Box display="flex" flexWrap="wrap" gap={1} mb={2}>
                      {((typeof selectedLog.action_items === 'string' ? JSON.parse(selectedLog.action_items) : selectedLog.action_items) || []).map((a) => (
                        <Chip key={a} label={a} color="secondary" size="small" />
                      ))}
                    </Box>

                    <Typography variant="subtitle2" color="text.secondary" gutterBottom>Representative Notes:</Typography>
                    <Typography variant="body2" color="text.secondary">
                      {selectedLog.representative_notes || 'N/A'}
                    </Typography>
                  </Box>
                )}
              </Grid>

              {/* History Trail audit logger */}
              <Grid item xs={12} md={5}>
                <Typography variant="h6" fontWeight={700} mb={1.5} display="flex" alignItems="center" gap={1}>
                  <History color="secondary" /> Audit History Trail
                </Typography>
                <Divider sx={{ mb: 2 }} />

                <List sx={{ maxHeight: 300, overflow: 'auto', bgcolor: 'rgba(0,0,0,0.1)', borderRadius: 2, p: 1.5 }}>
                  {selectedLog.history && selectedLog.history.map((h) => {
                    const changes = h.changed_fields;
                    return (
                      <ListItem key={h.id} disableGutters sx={{ alignItems: 'flex-start', mb: 1, borderBottom: '1px solid rgba(255,255,255,0.04)', pb: 1 }}>
                        <ListItemText
                          primary={
                            <Typography variant="caption" color="primary.main" fontWeight={700}>
                              Modified at {new Date(h.modified_at).toLocaleString()}
                            </Typography>
                          }
                          secondary={
                            <Box mt={0.5}>
                              {Object.keys(changes).map((field) => (
                                <Typography key={field} variant="caption" display="block" color="text.secondary">
                                  • <strong>{field}</strong> changed from <i>{JSON.stringify(changes[field].old)}</i> to <strong>{JSON.stringify(changes[field].new)}</strong>
                                </Typography>
                              ))}
                            </Box>
                          }
                        />
                      </ListItem>
                    );
                  })}
                  {(!selectedLog.history || selectedLog.history.length === 0) && (
                    <Typography variant="caption" color="text.secondary" display="block" textAlign="center" py={4}>
                      No modifications recorded yet. Record is clean.
                    </Typography>
                  )}
                </List>
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions sx={{ p: 2.5 }}>
            <Button onClick={() => setOpen(false)} color="inherit">Close</Button>
            {editMode ? (
              <>
                <Button onClick={() => setEditMode(false)} color="inherit">Cancel</Button>
                <Button onClick={handleUpdate} variant="contained" disabled={saving}>
                  {saving ? 'Saving...' : 'Save Changes'}
                </Button>
              </>
            ) : (
              <Button startIcon={<Edit />} variant="contained" onClick={() => setEditMode(true)}>
                Modify Log Fields
              </Button>
            )}
          </DialogActions>
        </Dialog>
      )}
    </Box>
  );
};

export default InteractionHistory;
