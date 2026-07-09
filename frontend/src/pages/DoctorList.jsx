import React, { useEffect, useState } from 'react';
import { Card, CardContent, Typography, TextField, Button, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, TablePagination, Dialog, DialogTitle, DialogContent, DialogActions, Grid, Box, Chip, IconButton, CircularProgress } from '@mui/material';
import Search from '@mui/icons-material/Search';
import Add from '@mui/icons-material/Add';
import AccountCircle from '@mui/icons-material/AccountCircle';
import LocalHospital from '@mui/icons-material/LocalHospital';
import Star from '@mui/icons-material/Star';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

const DoctorList = () => {
  const navigate = useNavigate();
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Pagination
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  
  // Register Doctor modal
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [hospital, setHospital] = useState('');
  const [specialization, setSpecialization] = useState('Cardiology');
  const [location, setLocation] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [potential, setPotential] = useState(70.0);
  const [distance, setDistance] = useState(3.0);
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState('');

  const fetchDoctors = async (query = '') => {
    try {
      setLoading(true);
      const res = await api.get(`/doctors?search=${query}`);
      setDoctors(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDoctors();
  }, []);

  const handleSearch = (e) => {
    setSearchTerm(e.target.value);
    fetchDoctors(e.target.value);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!name || !hospital || !specialization) {
      setErr('Please fill in name, hospital, and specialization');
      return;
    }
    setSubmitting(true);
    setErr('');
    try {
      const payload = {
        name,
        hospital,
        specialization,
        location,
        potential_score: parseFloat(potential),
        distance_from_rep: parseFloat(distance),
        prescription_potential: potential > 80 ? 'High' : potential > 50 ? 'Medium' : 'Low',
        priority
      };
      const res = await api.post('/doctors', payload);
      setDoctors([res.data, ...doctors]);
      setOpen(false);
      // Reset fields
      setName('');
      setHospital('');
      setLocation('');
    } catch (e) {
      setErr(e.response?.data?.detail || 'Failed to register doctor profile.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={4}>
        <Box>
          <Typography variant="h4" fontWeight={800} gutterBottom>
            Healthcare Professionals (HCPs)
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Manage targets, view proximity coordinates, and analyze potential scores.
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={() => setOpen(true)}
          sx={{ borderRadius: 3, fontWeight: 700 }}
        >
          Register New Doctor
        </Button>
      </Box>

      <Card sx={{ bgcolor: 'background.paper', borderRadius: 4, mb: 4 }}>
        <CardContent sx={{ p: 2 }}>
          <TextField
            fullWidth
            placeholder="Search doctors by name, hospital, or specialization..."
            value={searchTerm}
            onChange={handleSearch}
            InputProps={{
              startAdornment: <Search sx={{ color: 'text.secondary', mr: 1.5 }} />,
            }}
            sx={{
              '& .MuiOutlinedInput-root': {
                border: 'none',
                bgcolor: 'rgba(255,255,255,0.01)',
              }
            }}
          />
        </CardContent>
      </Card>

      {loading ? (
        <Box display="flex" justifyContent="center" py={8}>
          <CircularProgress color="primary" />
        </Box>
      ) : (
        <TableContainer component={Paper} sx={{ bgcolor: 'background.paper', borderRadius: 4, overflow: 'hidden' }}>
          <Table>
            <TableHead sx={{ bgcolor: 'rgba(255,255,255,0.02)' }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 700 }}>HCP Name</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Specialization</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Hospital</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Location</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="center">Proximity</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="center">Potential</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="center">Priority</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {doctors
                .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                .map((doc) => (
                  <TableRow
                    key={doc.id}
                    hover
                    onClick={() => navigate(`/doctors/${doc.id}`)}
                    sx={{ cursor: 'pointer', '&:hover': { bgcolor: 'rgba(255,255,255,0.02) !important' } }}
                  >
                    <TableCell sx={{ fontWeight: 600 }}>Dr. {doc.name}</TableCell>
                    <TableCell>{doc.specialization}</TableCell>
                    <TableCell>{doc.hospital}</TableCell>
                    <TableCell color="text.secondary">{doc.location || 'N/A'}</TableCell>
                    <TableCell align="center">
                      <Chip label={`${doc.distance_from_rep} km`} size="small" variant="outlined" color="secondary" />
                    </TableCell>
                    <TableCell align="center">
                      <Typography fontWeight={700} color={doc.potential_score > 80 ? 'success.main' : 'warning.main'}>
                        {doc.potential_score}
                      </Typography>
                    </TableCell>
                    <TableCell align="center">
                      <Chip
                        label={doc.priority}
                        size="small"
                        color={doc.priority === 'High' ? 'error' : doc.priority === 'Medium' ? 'warning' : 'default'}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              {doctors.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 6 }}>
                    <Typography color="text.secondary">No doctors found matching search criteria.</Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
          <TablePagination
            rowsPerPageOptions={[5, 10, 25]}
            component="div"
            count={doctors.length}
            rowsPerPage={rowsPerPage}
            page={page}
            onPageChange={handleChangePage}
            onRowsPerPageChange={handleChangeRowsPerPage}
          />
        </TableContainer>
      )}

      {/* Register Modal Dialog */}
      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>Register New HCP Profile</DialogTitle>
        <DialogContent dividers>
          {err && <Alert severity="error" sx={{ mb: 3 }}>{err}</Alert>}
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="HCP Full Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Rajesh Kumar"
                required
              />
            </Grid>
            <Grid item xs={6}>
              <TextField
                fullWidth
                label="Specialization"
                value={specialization}
                onChange={(e) => setSpecialization(e.target.value)}
                placeholder="e.g. Cardiology"
                required
              />
            </Grid>
            <Grid item xs={6}>
              <TextField
                fullWidth
                label="Hospital/Clinic"
                value={hospital}
                onChange={(e) => setHospital(e.target.value)}
                placeholder="e.g. Apollo Hospital"
                required
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Address/Location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. City Road, Sector 3"
              />
            </Grid>
            <Grid item xs={4}>
              <TextField
                fullWidth
                label="Distance (km)"
                type="number"
                inputProps={{ step: 0.1 }}
                value={distance}
                onChange={(e) => setDistance(e.target.value)}
              />
            </Grid>
            <Grid item xs={4}>
              <TextField
                fullWidth
                label="Potential (0-100)"
                type="number"
                value={potential}
                onChange={(e) => setPotential(e.target.value)}
              />
            </Grid>
            <Grid item xs={4}>
              <TextField
                fullWidth
                select
                label="Priority"
                SelectProps={{ native: true }}
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
              >
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </TextField>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ p: 2.5 }}>
          <Button onClick={() => setOpen(false)} color="inherit">Cancel</Button>
          <Button onClick={handleCreate} variant="contained" disabled={submitting}>
            {submitting ? 'Registering...' : 'Register Profile'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default DoctorList;
