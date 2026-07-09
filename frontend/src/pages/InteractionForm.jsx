import React, { useEffect, useState } from 'react';
import { 
  Grid, Card, CardContent, Typography, TextField, Button, MenuItem, 
  Box, Divider, Alert, Chip, RadioGroup, FormControlLabel, 
  Radio, CircularProgress, Dialog, DialogTitle, DialogContent, DialogActions
} from '@mui/material';
import Save from '@mui/icons-material/Save';
import ArrowBack from '@mui/icons-material/ArrowBack';
import Help from '@mui/icons-material/Help';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import api from '../services/api';

const InteractionForm = () => {
  const navigate = useNavigate();
  
  // Redux chat state
  const { crmData, agentAction } = useSelector((state) => state.chat);

  // Doctors catalog
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Form fields (controlled by Redux crmData updates)
  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [interactionType, setInteractionType] = useState('Meeting');
  const [meetingDate, setMeetingDate] = useState(new Date().toISOString().substring(0, 10));
  const [meetingTime, setMeetingTime] = useState('10:30');
  const [attendees, setAttendees] = useState('');
  const [topicsDiscussed, setTopicsDiscussed] = useState('');
  
  // Materials Shared list
  const [materialsShared, setMaterialsShared] = useState([]);
  
  // Samples Distributed list
  const [samplesDistributed, setSamplesDistributed] = useState([]);
  
  // Sentiment & Outcomes
  const [sentiment, setSentiment] = useState('Neutral');
  const [outcomes, setOutcomes] = useState('');
  const [followupActions, setFollowupActions] = useState('');

  // Statuses
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [err, setErr] = useState('');
  const [openHelp, setOpenHelp] = useState(false);

  // Fetch doctors on mount
  useEffect(() => {
    const fetchDoctors = async () => {
      try {
        const res = await api.get('/doctors');
        setDoctors(res.data);
        if (res.data.length > 0) {
          setSelectedDoctorId(res.data[0].id);
        }
      } catch (e) {
        console.error("Failed to load doctors:", e);
      } finally {
        setLoading(false);
      }
    };
    fetchDoctors();
  }, []);

  // Listen to Redux crmData to dynamically fill form fields live with rendering loop protection
  useEffect(() => {
    if (!crmData || Object.keys(crmData).length === 0) {
      // Clean form defaults if crmData is empty or reset
      if (doctors.length > 0 && selectedDoctorId !== doctors[0].id) {
        setSelectedDoctorId(doctors[0].id);
      }
      if (interactionType !== 'Meeting') setInteractionType('Meeting');
      const todayStr = new Date().toISOString().substring(0, 10);
      if (meetingDate !== todayStr) setMeetingDate(todayStr);
      if (topicsDiscussed !== '') setTopicsDiscussed('');
      if (materialsShared.length > 0) setMaterialsShared([]);
      if (sentiment !== 'Neutral') setSentiment('Neutral');
      if (outcomes !== '') setOutcomes('');
      if (followupActions !== '') setFollowupActions('');
      return;
    }

    // 1. Doctor matching & update (Supports edit command like "change doctor to Doctor John")
    if (crmData.doctor_name && doctors.length > 0) {
      const cleanedInputName = crmData.doctor_name.replace("Dr. ", "").trim().toLowerCase();
      const match = doctors.find(d => 
        d.name.toLowerCase().includes(cleanedInputName) || 
        cleanedInputName.includes(d.name.toLowerCase())
      );
      if (match) {
        if (match.id !== selectedDoctorId) {
          setSelectedDoctorId(match.id);
        }
      } else {
        // If doctor not found in catalog, add a temporary option
        const tempId = -999;
        const tempDoctor = {
          id: tempId,
          name: crmData.doctor_name.replace("Dr. ", ""),
          specialization: crmData.specialization || "General Medicine",
          hospital: crmData.hospital || "Apollo Hospital"
        };
        
        if (!doctors.find(d => d.id === tempId || d.name.toLowerCase() === tempDoctor.name.toLowerCase())) {
          setDoctors(prev => [...prev, tempDoctor]);
        }
        if (selectedDoctorId !== tempId) {
          setSelectedDoctorId(tempId);
        }
      }
    }

    // 2. Interaction Type (default to Meeting, parse if present)
    if (crmData.interaction_type) {
      const parsedType = crmData.interaction_type.charAt(0).toUpperCase() + crmData.interaction_type.slice(1).toLowerCase();
      if (['Meeting', 'Call', 'Email', 'Presentation'].includes(parsedType) && parsedType !== interactionType) {
        setInteractionType(parsedType);
      }
    }

    // 3. Topics Discussed & Materials Shared
    if (crmData.products_discussed && crmData.products_discussed.length > 0) {
      const discussedProds = Array.isArray(crmData.products_discussed) 
        ? crmData.products_discussed 
        : [crmData.products_discussed];
      
      const newTopics = `Discussed ${discussedProds.join(', ')}. ${crmData.doctor_feedback || ''}`;
      if (newTopics !== topicsDiscussed) {
        setTopicsDiscussed(newTopics);
      }

      // Check array equality to prevent redundant state trigger loops
      const hasChanged = materialsShared.length !== discussedProds.length || 
                         discussedProds.some((p, i) => p !== materialsShared[i]);
      if (hasChanged) {
        setMaterialsShared(discussedProds);
      }
    } else {
      const newFeedback = crmData.doctor_feedback || '';
      if (newFeedback !== topicsDiscussed) {
        setTopicsDiscussed(newFeedback);
      }
      if (materialsShared.length > 0) {
        setMaterialsShared([]);
      }
    }

    // 4. Sentiment
    if (crmData.doctor_sentiment) {
      const sentimentMap = {
        'Positive': 'Positive',
        'Neutral': 'Neutral',
        'Negative': 'Negative'
      };
      const mappedSentiment = sentimentMap[crmData.doctor_sentiment];
      if (mappedSentiment && mappedSentiment !== sentiment) {
        setSentiment(mappedSentiment);
      }
    }

    // 5. Outcomes
    const newOutcomes = crmData.meeting_summary || crmData.doctor_feedback || '';
    if (newOutcomes !== outcomes) {
      setOutcomes(newOutcomes);
    }

    // 6. Follow-up Actions
    let newFollowup = '';
    if (crmData.action_items && crmData.action_items.length > 0) {
      const actionsList = Array.isArray(crmData.action_items) ? crmData.action_items : [crmData.action_items];
      newFollowup = actionsList.map(a => `- ${a}`).join('\n');
    }
    if (crmData.follow_up_notes) {
      newFollowup = newFollowup ? `${newFollowup}\n- Note: ${crmData.follow_up_notes}` : `- Note: ${crmData.follow_up_notes}`;
    }
    if (newFollowup !== followupActions) {
      setFollowupActions(newFollowup);
    }

    // 7. Next Follow up date
    if (crmData.next_follow_up_date) {
      const dateStr = crmData.next_follow_up_date.substring(0, 10);
      if (dateStr !== meetingDate) {
        setMeetingDate(dateStr);
      }
    }
  }, [crmData, doctors, selectedDoctorId, interactionType, meetingDate, topicsDiscussed, materialsShared, sentiment, outcomes, followupActions]);

  // Handle success message when agent successfully saves visit log (no auto-redirect)
  useEffect(() => {
    if (agentAction === 'saved') {
      setSuccess(true);
    }
  }, [agentAction]);

  // Submit manual form data
  const handleSubmitForm = async (e) => {
    e.preventDefault();
    if (!selectedDoctorId) {
      setErr('Please select a healthcare professional.');
      return;
    }

    setSubmitting(true);
    setErr('');
    setSuccess(false);

    try {
      let docId = parseInt(selectedDoctorId);
      let docLoc = 'Clinic';
      
      // If it's a new doctor dynamically added from chat notes, register them on backend first
      if (docId === -999) {
        const docName = crmData.doctor_name || "New Doctor";
        const docHospital = crmData.hospital || "Apollo Hospital";
        const docSpecialty = crmData.specialization || "General Medicine";
        
        const newDocRes = await api.post('/doctors', {
          name: docName.replace("Dr. ", ""),
          hospital: docHospital,
          specialization: docSpecialty,
          location: docHospital,
          potential_score: 60.0,
          distance_from_rep: 5.0,
          prescription_potential: "Medium",
          priority: "Medium"
        });
        docId = newDocRes.data.id;
        docLoc = newDocRes.data.hospital;
      } else {
        docLoc = doctors.find(d => d.id === docId)?.hospital || 'Clinic';
      }

      const payload = {
        doctor_id: docId,
        meeting_date: new Date().toISOString(),
        meeting_time: meetingTime,
        location: docLoc,
        purpose: interactionType + " HCP Visit",
        products_discussed: materialsShared,
        competitor_products: crmData.competitor_products || [],
        doctor_feedback: outcomes || topicsDiscussed,
        doctor_sentiment: sentiment,
        next_follow_up_date: new Date(new Date().setDate(new Date().getDate() + 14)).toISOString(),
        follow_up_notes: followupActions,
        prescription_potential: 'Medium',
        priority: 'Medium',
        action_items: followupActions ? followupActions.split('\n').map(l => l.replace('- ', '')) : [],
        representative_notes: `Logged via side-screen AI Assistant. Attendees: ${attendees}`,
        meeting_summary: outcomes || `Logged visit. Purpose: ${interactionType}. Sentiment: ${sentiment}`
      };

      await api.post('/interactions', payload);
      setSuccess(true);

    } catch (error) {
      setErr(error.response?.data?.detail || 'Failed to submit interaction.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" py={12}>
        <CircularProgress color="primary" />
      </Box>
    );
  }

  return (
    <Box sx={{ pb: 6 }}>
      {/* Title Header */}
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Box display="flex" alignItems="center" gap={2}>
          <Button 
            startIcon={<ArrowBack />} 
            onClick={() => navigate('/dashboard')} 
            variant="outlined"
            sx={{ borderRadius: 2 }}
          >
            Dashboard
          </Button>
          <Typography variant="h5" fontWeight={800} className="glow-text">
            Log HCP Interaction
          </Typography>
        </Box>
        <Box display="flex" gap={1.5} alignItems="center">
          <Button 
            startIcon={<Help />} 
            onClick={() => setOpenHelp(true)} 
            variant="outlined" 
            color="secondary"
            sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600 }}
          >
            AI Agent Blueprint
          </Button>
          <Button 
            variant="text" 
            onClick={() => navigate('/interactions')}
            sx={{ fontWeight: 600 }}
          >
            View Log History
          </Button>
        </Box>
      </Box>

      {success && <Alert severity="success" sx={{ mb: 3 }}>Interaction saved successfully! Redirecting...</Alert>}
      {err && <Alert severity="error" sx={{ mb: 3 }}>{err}</Alert>}

      <Grid container>
        {/* CENTERED STRUCTURED FORM (Manually Read-Only, populated via AI Assistant) */}
        <Grid item xs={12} lg={9} sx={{ mx: 'auto' }}>
          <Box>
            <Card sx={{ 
              background: 'rgba(23, 18, 38, 0.4)', 
              backdropFilter: 'blur(16px)', 
              border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: 4, 
              boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.37)'
            }}>
              <CardContent sx={{ p: 4 }}>
                <Box display="flex" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
                  <Typography variant="h6" fontWeight={700}>
                    Interaction Details (Filled Live by Side AI Assistant)
                  </Typography>
                  <Chip 
                    label="AI Managed Fields Only" 
                    color="secondary" 
                    size="small" 
                    variant="filled"
                    sx={{ 
                      fontWeight: 700, 
                      fontSize: 11,
                      background: 'linear-gradient(45deg, #a855f7, #6366f1)',
                      boxShadow: '0 0 10px rgba(168, 85, 247, 0.4)'
                    }} 
                  />
                </Box>
                
                <Grid container spacing={2.5}>
                  {/* HCP Name Selection */}
                  <Grid item xs={12} sm={8}>
                    <Typography variant="body2" sx={{ mb: 0.8, fontWeight: 500, color: 'text.secondary' }}>
                      HCP Name
                    </Typography>
                    <TextField
                      select
                      disabled
                      fullWidth
                      value={selectedDoctorId}
                      required
                      variant="outlined"
                    >
                      {selectedDoctorId === '' && <MenuItem value="">Select HCP...</MenuItem>}
                      {doctors.map((d) => (
                        <MenuItem key={d.id} value={d.id}>
                          Dr. {d.name} ({d.specialization} - {d.hospital})
                        </MenuItem>
                      ))}
                    </TextField>
                  </Grid>

                  {/* Interaction Type */}
                  <Grid item xs={12} sm={4}>
                    <Typography variant="body2" sx={{ mb: 0.8, fontWeight: 500, color: 'text.secondary' }}>
                      Interaction Type
                    </Typography>
                    <TextField
                      select
                      disabled
                      fullWidth
                      value={interactionType}
                      variant="outlined"
                    >
                      <MenuItem value="Meeting">Meeting</MenuItem>
                      <MenuItem value="Call">Call</MenuItem>
                      <MenuItem value="Email">Email</MenuItem>
                      <MenuItem value="Presentation">Presentation</MenuItem>
                    </TextField>
                  </Grid>

                  {/* Date & Time (inline) */}
                  <Grid item xs={12} sm={6}>
                    <Typography variant="body2" sx={{ mb: 0.8, fontWeight: 500, color: 'text.secondary' }}>
                      Date
                    </Typography>
                    <TextField
                      fullWidth
                      type="date"
                      value={meetingDate}
                      InputProps={{ readOnly: true }}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <Typography variant="body2" sx={{ mb: 0.8, fontWeight: 500, color: 'text.secondary' }}>
                      Time
                    </Typography>
                    <TextField
                      fullWidth
                      type="time"
                      value={meetingTime}
                      InputProps={{ readOnly: true }}
                    />
                  </Grid>

                  {/* Attendees */}
                  <Grid item xs={12}>
                    <Typography variant="body2" sx={{ mb: 0.8, fontWeight: 500, color: 'text.secondary' }}>
                      Attendees
                    </Typography>
                    <TextField
                      fullWidth
                      placeholder="Attendees details extracted by side AI..."
                      value={attendees}
                      InputProps={{ readOnly: true }}
                    />
                  </Grid>

                  {/* Topics Discussed */}
                  <Grid item xs={12}>
                    <Typography variant="body2" sx={{ mb: 0.8, fontWeight: 500, color: 'text.secondary' }}>
                      Topics Discussed
                    </Typography>
                    <TextField
                      fullWidth
                      multiline
                      rows={3}
                      placeholder="Discussion points extracted by side AI..."
                      value={topicsDiscussed}
                      InputProps={{ readOnly: true }}
                    />
                  </Grid>

                  {/* Materials Shared & Samples Distributed */}
                  <Grid item xs={12}>
                    <Divider sx={{ my: 1.5, borderColor: 'rgba(255,255,255,0.06)' }} />
                    <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 2, color: 'primary.light' }}>
                      Materials Shared / Samples Distributed
                    </Typography>
                    
                    <Grid container spacing={2}>
                      {/* Materials Shared List */}
                      <Grid item xs={12} sm={6}>
                        <Typography variant="body2" sx={{ mb: 0.8, fontWeight: 500, color: 'text.secondary' }}>
                          Materials Shared
                        </Typography>
                        <Box display="flex" flexWrap="wrap" gap={0.5} mt={1}>
                          {materialsShared.length > 0 ? (
                            materialsShared.map((item, index) => (
                              <Chip 
                                key={index} 
                                label={item} 
                                color="secondary"
                                size="small"
                                variant="outlined"
                              />
                            ))
                          ) : (
                            <Typography variant="caption" color="text.secondary">None registered yet</Typography>
                          )}
                        </Box>
                      </Grid>

                      {/* Samples Distributed List */}
                      <Grid item xs={12} sm={6}>
                        <Typography variant="body2" sx={{ mb: 0.8, fontWeight: 500, color: 'text.secondary' }}>
                          Samples Distributed
                        </Typography>
                        <Box display="flex" flexWrap="wrap" gap={0.5} mt={1}>
                          {samplesDistributed.length > 0 ? (
                            samplesDistributed.map((item, index) => (
                              <Chip 
                                key={index} 
                                label={item} 
                                color="success"
                                size="small"
                                variant="outlined"
                              />
                            ))
                          ) : (
                            <Typography variant="caption" color="text.secondary">None registered yet</Typography>
                          )}
                        </Box>
                      </Grid>
                    </Grid>
                  </Grid>

                  {/* Observed/Inferred HCP Sentiment */}
                  <Grid item xs={12}>
                    <Divider sx={{ my: 1, borderColor: 'rgba(255,255,255,0.06)' }} />
                    <Typography variant="body2" sx={{ mb: 0.8, fontWeight: 600, color: 'text.secondary' }}>
                      Observed/Inferred HCP Sentiment
                    </Typography>
                    <RadioGroup 
                      row 
                      value={sentiment} 
                    >
                      <FormControlLabel value="Positive" control={<Radio disabled color="success" />} label="Positive 😊" />
                      <FormControlLabel value="Neutral" control={<Radio disabled color="warning" />} label="Neutral 😐" />
                      <FormControlLabel value="Negative" control={<Radio disabled color="error" />} label="Negative 🙁" />
                    </RadioGroup>
                  </Grid>

                  {/* Outcomes */}
                  <Grid item xs={12}>
                    <Typography variant="body2" sx={{ mb: 0.8, fontWeight: 500, color: 'text.secondary' }}>
                      Outcomes
                    </Typography>
                    <TextField
                      fullWidth
                      multiline
                      rows={2.5}
                      placeholder="Outcomes extracted by side AI..."
                      value={outcomes}
                      InputProps={{ readOnly: true }}
                    />
                  </Grid>

                  {/* Follow-up Actions */}
                  <Grid item xs={12}>
                    <Typography variant="body2" sx={{ mb: 0.8, fontWeight: 500, color: 'text.secondary' }}>
                      Follow-up Actions
                    </Typography>
                    <TextField
                      fullWidth
                      multiline
                      rows={2.5}
                      placeholder="Follow-up actions extracted by side AI..."
                      value={followupActions}
                      InputProps={{ readOnly: true }}
                    />
                  </Grid>
                </Grid>


              </CardContent>
            </Card>
          </Box>
        </Grid>
      </Grid>

      {/* Dialog for LangGraph AI Agent & 5 Tools Blueprint */}
      <Dialog 
        open={openHelp} 
        onClose={() => setOpenHelp(false)} 
        maxWidth="md" 
        fullWidth
        PaperProps={{
          sx: {
            background: 'rgba(23, 18, 38, 0.95)',
            backdropFilter: 'blur(20px)',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: 4,
            p: 2
          }
        }}
      >
        <DialogTitle sx={{ fontWeight: 800, color: 'secondary.light', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
          LangGraph AI Agent & Tools Blueprint
        </DialogTitle>
        <DialogContent sx={{ mt: 2 }}>
          <Typography variant="subtitle1" fontWeight={700} color="primary.light" gutterBottom>
            Role of the LangGraph Agent in Managing HCP Interactions:
          </Typography>
          <Typography variant="body2" paragraph sx={{ color: 'rgba(255,255,255,0.8)', lineHeight: 1.6, mb: 3 }}>
            The LangGraph agent operates as a state-machine orchestrator. It manages the conversation thread, parses unstructured inputs from sales representatives, and dynamically extracts key medical entities (such as Doctor Name, Hospital, Products Discussed, and Feedback). The agent loops back to ask targeted questions if any mandatory information is missing, validating form completeness in real-time, and triggers core databases and reminder workflows once the details are finalized.
          </Typography>

          <Typography variant="subtitle1" fontWeight={700} color="primary.light" gutterBottom>
            The 5 Active Agent Tools Integrated:
          </Typography>
          
          <Box display="flex" flexDirection="column" gap={2} mt={1}>
            <Box p={1.8} borderRadius={2} bgcolor="rgba(255,255,255,0.02)" border="1px solid rgba(255,255,255,0.04)">
              <Typography variant="subtitle2" fontWeight={700} color="secondary.light">
                1. Log Interaction Tool (log_interaction_tool)
              </Typography>
              <Typography variant="caption" sx={{ display: 'block', mt: 0.5, color: 'rgba(255,255,255,0.7)', lineHeight: 1.5 }}>
                Validates the final compiled state. It dynamically checks for doctor registry matches, creates new physician files if they are not pre-registered, registers the visit logs in the PostgreSQL database, and schedules follow-up email notifications.
              </Typography>
            </Box>

            <Box p={1.8} borderRadius={2} bgcolor="rgba(255,255,255,0.02)" border="1px solid rgba(255,255,255,0.04)">
              <Typography variant="subtitle2" fontWeight={700} color="secondary.light">
                2. Edit Interaction Tool (edit_interaction_tool)
              </Typography>
              <Typography variant="caption" sx={{ display: 'block', mt: 0.5, color: 'rgba(255,255,255,0.7)', lineHeight: 1.5 }}>
                Allows modifications of existing logs. It evaluates the delta between the old properties and new entries, registering audit trails inside the `interaction_histories` database table for security and compliance tracking.
              </Typography>
            </Box>

            <Box p={1.8} borderRadius={2} bgcolor="rgba(255,255,255,0.02)" border="1px solid rgba(255,255,255,0.04)">
              <Typography variant="subtitle2" fontWeight={700} color="secondary.light">
                3. Doctor Recommendation Tool (doctor_recommendation_tool)
              </Typography>
              <Typography variant="caption" sx={{ display: 'block', mt: 0.5, color: 'rgba(255,255,255,0.7)', lineHeight: 1.5 }}>
                Analyzes doctor priority scales. It ranks target physicians for representatives to visit, weighing relative travel distance, specialty alignment, potential script score, and days elapsed since the last meeting.
              </Typography>
            </Box>

            <Box p={1.8} borderRadius={2} bgcolor="rgba(255,255,255,0.02)" border="1px solid rgba(255,255,255,0.04)">
              <Typography variant="subtitle2" fontWeight={700} color="secondary.light">
                4. Meeting Summary Tool (meeting_summary_tool)
              </Typography>
              <Typography variant="caption" sx={{ display: 'block', mt: 0.5, color: 'rgba(255,255,255,0.7)', lineHeight: 1.5 }}>
                Synthesizes unstructured transcripts and conversation inputs. It extracts feedback details, classifies positive/negative doctor sentiment, and compiles professional summaries alongside bulleted action items.
              </Typography>
            </Box>

            <Box p={1.8} borderRadius={2} bgcolor="rgba(255,255,255,0.02)" border="1px solid rgba(255,255,255,0.04)">
              <Typography variant="subtitle2" fontWeight={700} color="secondary.light">
                5. Follow-up Reminder Tool (follow_up_reminder_tool)
              </Typography>
              <Typography variant="caption" sx={{ display: 'block', mt: 0.5, color: 'rgba(255,255,255,0.7)', lineHeight: 1.5 }}>
                Drafts customized, professional follow-up email letters for HCPs based on the meeting notes and schedules alert warnings in the database.
              </Typography>
            </Box>
          </Box>
        </DialogContent>
        <DialogActions sx={{ borderTop: '1px solid rgba(255,255,255,0.06)', mt: 1, px: 3, pb: 2 }}>
          <Button onClick={() => setOpenHelp(false)} variant="contained" color="primary" sx={{ borderRadius: 2 }}>
            Close Blueprint
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default InteractionForm;
