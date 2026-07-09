import React, { useEffect, useState } from 'react';
import { Card, CardContent, Typography, Grid, Box, CircularProgress, Alert } from '@mui/material';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import Assessment from '@mui/icons-material/Assessment';
import Timeline from '@mui/icons-material/Timeline';
import PieIcon from '@mui/icons-material/PieChart';
import LocalPharmacy from '@mui/icons-material/LocalPharmacy';
import api from '../services/api';

const COLORS = ['#4ade80', '#94a3b8', '#f87171']; // green, silver, red

const Analytics = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        setLoading(true);
        const res = await api.get('/ai/analytics');
        setData(res.data);
      } catch (e) {
        setErr('Could not fetch CRM statistics.');
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, []);

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="50vh">
        <CircularProgress />
      </Box>
    );
  }

  if (err || !data) {
    return (
      <Box py={4}>
        <Alert severity="error">{err || 'No statistics available.'}</Alert>
      </Box>
    );
  }

  // 1. Sentiment chart data
  const sentimentData = [
    { name: 'Positive', value: data.sentiments.Positive || 0 },
    { name: 'Neutral', value: data.sentiments.Neutral || 0 },
    { name: 'Negative', value: data.sentiments.Negative || 0 }
  ].filter(item => item.value > 0);

  // 2. Specialty chart data
  const specialtyData = Object.keys(data.specialties).map(spec => ({
    name: spec,
    Count: data.specialties[spec]
  }));

  // 3. Product Share data
  const productData = Object.keys(data.products).map(prod => ({
    name: prod,
    Mentions: data.products[prod]
  }));

  // 4. Potential Share data
  const potentialData = Object.keys(data.potentials).map(pot => ({
    name: pot,
    Count: data.potentials[pot]
  }));

  return (
    <Box>
      <Box mb={4}>
        <Typography variant="h4" fontWeight={800} gutterBottom>
          CRM Analytics Insights
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Analyze clinical feedback indices, medical product shares, and HCP potential metrics.
        </Typography>
      </Box>

      <Grid container spacing={3}>
        {/* Sentiment breakdown Pie */}
        <Grid item xs={12} md={6}>
          <Card sx={{ bgcolor: 'background.paper', borderRadius: 4 }}>
            <CardContent>
              <Typography variant="h6" fontWeight={700} display="flex" alignItems="center" gap={1} mb={2}>
                <PieIcon color="primary" /> Visit Sentiment Analysis
              </Typography>
              <Box height={300}>
                {sentimentData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={sentimentData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={100}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {sentimentData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <Box display="flex" alignItems="center" justifyContent="center" height="100%">
                    <Typography color="text.secondary">No sentiment logs logged yet.</Typography>
                  </Box>
                )}
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Product Shares Bar */}
        <Grid item xs={12} md={6}>
          <Card sx={{ bgcolor: 'background.paper', borderRadius: 4 }}>
            <CardContent>
              <Typography variant="h6" fontWeight={700} display="flex" alignItems="center" gap={1} mb={2}>
                <LocalPharmacy color="secondary" /> Product Discussion Shares
              </Typography>
              <Box height={300}>
                {productData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={productData}>
                      <XAxis dataKey="name" stroke="#94a3b8" />
                      <YAxis stroke="#94a3b8" />
                      <Tooltip cursor={{ fill: 'rgba(255,255,255,0.02)' }} />
                      <Bar dataKey="Mentions" fill="#22d3ee" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <Box display="flex" alignItems="center" justifyContent="center" height="100%">
                    <Typography color="text.secondary">No product catalog references logged yet.</Typography>
                  </Box>
                )}
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Doctor Specialty Distribution */}
        <Grid item xs={12} md={6}>
          <Card sx={{ bgcolor: 'background.paper', borderRadius: 4 }}>
            <CardContent>
              <Typography variant="h6" fontWeight={700} display="flex" alignItems="center" gap={1} mb={2}>
                <Assessment color="primary" /> HCP Specialty Allocations
              </Typography>
              <Box height={300}>
                {specialtyData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={specialtyData} layout="vertical">
                      <XAxis type="number" stroke="#94a3b8" />
                      <YAxis dataKey="name" type="category" stroke="#94a3b8" width={100} />
                      <Tooltip cursor={{ fill: 'rgba(255,255,255,0.02)' }} />
                      <Bar dataKey="Count" fill="#a78bfa" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <Box display="flex" alignItems="center" justifyContent="center" height="100%">
                    <Typography color="text.secondary">No HCP specialty logs.</Typography>
                  </Box>
                )}
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Prescription potential Radial counts */}
        <Grid item xs={12} md={6}>
          <Card sx={{ bgcolor: 'background.paper', borderRadius: 4 }}>
            <CardContent>
              <Typography variant="h6" fontWeight={700} display="flex" alignItems="center" gap={1} mb={2}>
                <Timeline color="secondary" /> HCP Prescription Potential Index
              </Typography>
              <Box height={300}>
                {potentialData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={potentialData}
                        cx="50%"
                        cy="50%"
                        outerRadius={90}
                        fill="#8884d8"
                        dataKey="Count"
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      >
                        {potentialData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={index === 0 ? '#a78bfa' : index === 1 ? '#22d3ee' : '#38bdf8'} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <Box display="flex" alignItems="center" justifyContent="center" height="100%">
                    <Typography color="text.secondary">No data logged.</Typography>
                  </Box>
                )}
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default Analytics;
