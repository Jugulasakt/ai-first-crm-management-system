import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, Typography, Box, TextField, Button, Grid, Chip, List, ListItem, Avatar, CircularProgress, Divider, Paper, IconButton, Tooltip, Alert } from '@mui/material';
import Send from '@mui/icons-material/Send';
import Mic from '@mui/icons-material/Mic';
import Refresh from '@mui/icons-material/Refresh';
import Assignment from '@mui/icons-material/Assignment';
import Person from '@mui/icons-material/Person';
import Assistant from '@mui/icons-material/Assistant';
import CheckCircle from '@mui/icons-material/CheckCircle';
import Help from '@mui/icons-material/Help';
import Info from '@mui/icons-material/Info';
import ReactMarkdown from 'react-markdown';
import api from '../services/api';

const AIChat = () => {
  const [session_id, setSessionId] = useState(`session_${Math.random().toString(36).substr(2, 9)}`);
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState([]);
  const [crmData, setCrmData] = useState({});
  const [missingFields, setMissingFields] = useState([]);
  const [agentAction, setAgentAction] = useState('ask_question');
  
  // Statuses
  const [loading, setLoading] = useState(false);
  const [recording, setRecording] = useState(false);
  const [infoAlert, setInfoAlert] = useState('Chat naturally to log your visit. E.g. "I met Dr. Kumar today at Apollo Hospital. Discussed Lipitor."');
  
  const chatEndRef = useRef(null);

  // Initialize session
  const initSession = async (reset = false) => {
    try {
      setLoading(true);
      if (reset) {
        await api.post(`/ai/session/${session_id}/reset`);
      }
      const res = await api.get(`/ai/session/${session_id}`);
      setMessages(res.data.messages);
      setCrmData(res.data.crm_data);
      setMissingFields(res.data.missing_fields || []);
      setAgentAction(res.data.agent_action);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    initSession();
  }, [session_id]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (textToSend = '') => {
    const text = textToSend || message;
    if (!text.trim()) return;

    setMessage('');
    // Optimistically add user message
    setMessages((prev) => [...prev, { role: 'user', content: text }]);
    setLoading(true);

    try {
      const res = await api.post('/ai/chat', {
        session_id,
        message: text
      });
      setMessages(res.data.messages);
      setCrmData(res.data.crm_data);
      setMissingFields(res.data.missing_fields || []);
      setAgentAction(res.data.agent_action);
      
      if (res.data.agent_action === 'saved') {
        setInfoAlert('Visit log successfully compiled and saved to CRM database!');
      } else if (res.data.missing_fields.length > 0) {
        setInfoAlert(`Logging visit: ${res.data.missing_fields.length} mandatory fields left.`);
      }
    } catch (e) {
      console.error(e);
      setMessages((prev) => [...prev, { role: 'assistant', content: '❌ Failed to process chat message. Ensure API server is online.' }]);
    } finally {
      setLoading(false);
    }
  };

  // Client-Side Speech to Text recording
  const handleVoiceInput = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Voice Recognition is not supported by your browser. Use Google Chrome.');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.lang = 'en-US';
    recognition.interimResults = false;

    recognition.onstart = () => {
      setRecording(true);
    };

    recognition.onresult = (event) => {
      const speechToText = event.results[0][0].transcript;
      setMessage(speechToText);
      // Option to immediately send
      handleSend(speechToText);
    };

    recognition.onerror = (e) => {
      console.error(e);
      setRecording(false);
    };

    recognition.onend = () => {
      setRecording(false);
    };

    recognition.start();
  };

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={4}>
        <Box>
          <Typography variant="h4" fontWeight={800} gutterBottom>
            AI visit Logging Chat
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Log doctor visits by simply talking to our LangGraph CRM assistant.
          </Typography>
        </Box>
        <Button 
          startIcon={<Refresh />} 
          variant="outlined" 
          onClick={() => initSession(true)}
          sx={{ borderRadius: 3 }}
        >
          Reset Session Thread
        </Button>
      </Box>

      {infoAlert && (
        <Alert 
          severity={agentAction === 'saved' ? 'success' : 'info'} 
          icon={<Info />}
          sx={{ mb: 3, borderRadius: 2 }}
        >
          {infoAlert}
        </Alert>
      )}

      <Grid container spacing={3}>
        {/* ChatGPT Style Conversational Window */}
        <Grid item xs={12} md={7}>
          <Card 
            sx={{ 
              bgcolor: 'background.paper', 
              borderRadius: 4, 
              height: 550, 
              display: 'flex', 
              flexDirection: 'column',
              boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.3)'
            }}
          >
            <CardContent sx={{ flexGrow: 1, overflow: 'auto', p: 3, display: 'flex', flexDirection: 'column', gap: 2 }}>
              {messages.map((m, idx) => {
                const isUser = m.role === 'user';
                return (
                  <Box 
                    key={idx} 
                    display="flex" 
                    justifyContent={isUser ? 'flex-end' : 'flex-start'} 
                    gap={1.5}
                  >
                    {!isUser && (
                      <Avatar sx={{ bgcolor: 'secondary.main', width: 36, height: 36 }}>
                        <Assistant fontSize="small" />
                      </Avatar>
                    )}
                    <Paper 
                      sx={{ 
                        p: 2, 
                        maxWidth: '75%', 
                        borderRadius: isUser ? '16px 16px 0px 16px' : '0px 16px 16px 16px',
                        bgcolor: isUser ? 'primary.main' : 'rgba(255, 255, 255, 0.03)',
                        color: isUser ? 'primary.contrastText' : 'text.primary',
                        border: isUser ? 'none' : '1px solid rgba(255,255,255,0.06)'
                      }}
                    >
                      <ReactMarkdown>{m.content}</ReactMarkdown>
                    </Paper>
                    {isUser && (
                      <Avatar sx={{ bgcolor: 'primary.dark', width: 36, height: 36 }}>
                        <Person fontSize="small" />
                      </Avatar>
                    )}
                  </Box>
                );
              })}
              
              {loading && (
                <Box display="flex" gap={1.5} alignItems="center">
                  <Avatar sx={{ bgcolor: 'secondary.main', width: 36, height: 36 }}>
                    <Assistant fontSize="small" />
                  </Avatar>
                  <Paper sx={{ p: 2, bgcolor: 'rgba(255, 255, 255, 0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
                    <Box display="flex" gap={0.5}>
                      <Box className="glow-indicator" sx={{ width: 6, height: 6, bgcolor: 'text.secondary', borderRadius: '50%' }} />
                      <Box className="glow-indicator" sx={{ width: 6, height: 6, bgcolor: 'text.secondary', borderRadius: '50%', animationDelay: '0.2s' }} />
                      <Box className="glow-indicator" sx={{ width: 6, height: 6, bgcolor: 'text.secondary', borderRadius: '50%', animationDelay: '0.4s' }} />
                    </Box>
                  </Paper>
                </Box>
              )}
              <div ref={chatEndRef} />
            </CardContent>

            <Divider />
            
            <Box p={2} display="flex" gap={1} alignItems="center" sx={{ bgcolor: 'rgba(0,0,0,0.1)' }}>
              <Tooltip title="Voice to Text Input">
                <IconButton 
                  color={recording ? 'error' : 'secondary'} 
                  onClick={handleVoiceInput}
                  className={recording ? 'glow-indicator' : ''}
                >
                  <Mic />
                </IconButton>
              </Tooltip>
              
              <TextField
                fullWidth
                placeholder={recording ? 'Listening...' : 'Type visit updates...'}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                disabled={recording}
              />
              
              <Button 
                variant="contained" 
                onClick={() => handleSend()}
                sx={{ borderRadius: 3, height: 50, minWidth: 50 }}
              >
                <Send />
              </Button>
            </Box>
          </Card>
        </Grid>

        {/* Real-time CRM Extraction Panel */}
        <Grid item xs={12} md={5}>
          <Card sx={{ bgcolor: 'background.paper', borderRadius: 4, height: 550, display: 'flex', flexDirection: 'column' }}>
            <CardContent sx={{ overflow: 'auto', p: 3 }}>
              <Typography variant="h6" fontWeight={700} display="flex" alignItems="center" gap={1} mb={2}>
                <Assignment color="secondary" /> Live CRM Field Extraction
              </Typography>
              <Divider sx={{ mb: 2 }} />

              <Box display="flex" flexDirection="column" gap={2}>
                <Box>
                  <Typography variant="caption" color="text.secondary">HCP Profile Name</Typography>
                  <Typography variant="body2" fontWeight={600} color={crmData.doctor_name ? 'success.main' : 'error.main'}>
                    {crmData.doctor_name || '❌ Missing field'}
                  </Typography>
                </Box>
                
                <Box>
                  <Typography variant="caption" color="text.secondary">Hospital/Clinic Name</Typography>
                  <Typography variant="body2" fontWeight={600} color={crmData.hospital ? 'success.main' : 'error.main'}>
                    {crmData.hospital || '❌ Missing field'}
                  </Typography>
                </Box>

                <Box>
                  <Typography variant="caption" color="text.secondary">Specialization</Typography>
                  <Typography variant="body2" fontWeight={600}>
                    {crmData.specialization || 'N/A'}
                  </Typography>
                </Box>

                <Box>
                  <Typography variant="caption" color="text.secondary">Products Discussed</Typography>
                  <Box display="flex" flexWrap="wrap" gap={0.5} mt={0.5}>
                    {crmData.products_discussed && crmData.products_discussed.length > 0 ? (
                      crmData.products_discussed.map((p) => (
                        <Chip key={p} label={p} size="small" color="primary" />
                      ))
                    ) : (
                      <Typography variant="body2" color="error.main" fontWeight={600}>❌ Missing field</Typography>
                    )}
                  </Box>
                </Box>

                <Box>
                  <Typography variant="caption" color="text.secondary">Competitor Products</Typography>
                  <Box display="flex" flexWrap="wrap" gap={0.5} mt={0.5}>
                    {crmData.competitor_products && crmData.competitor_products.length > 0 ? (
                      crmData.competitor_products.map((c) => (
                        <Chip key={c} label={c} size="small" variant="outlined" color="warning" />
                      ))
                    ) : (
                      <Typography variant="caption" color="text.secondary">None detected</Typography>
                    )}
                  </Box>
                </Box>

                <Box>
                  <Typography variant="caption" color="text.secondary">Doctor Response Feedback</Typography>
                  <Typography variant="body2" color={crmData.doctor_feedback ? 'text.primary' : 'error.main'} fontWeight={crmData.doctor_feedback ? 500 : 600}>
                    {crmData.doctor_feedback || '❌ Missing field'}
                  </Typography>
                </Box>

                <Box>
                  <Typography variant="caption" color="text.secondary">Doctor Mood / Sentiment</Typography>
                  <Box mt={0.5}>
                    <Chip 
                      label={crmData.doctor_sentiment || 'Neutral'} 
                      size="small" 
                      color={crmData.doctor_sentiment === 'Positive' ? 'success' : crmData.doctor_sentiment === 'Negative' ? 'error' : 'default'}
                    />
                  </Box>
                </Box>

                <Box>
                  <Typography variant="caption" color="text.secondary">Next Follow-Up Plan</Typography>
                  <Typography variant="body2" fontWeight={600}>
                    Date: {crmData.next_follow_up_date ? crmData.next_follow_up_date.slice(0, 10) : 'Standard 14-days auto schedule'}
                  </Typography>
                </Box>
              </Box>

              {agentAction === 'confirm_save' && (
                <Box mt={3} p={2} bgcolor="rgba(74, 222, 128, 0.1)" border="1px dashed" borderColor="success.main" borderRadius={2} textAlign="center">
                  <CheckCircle color="success" sx={{ fontSize: 32, mb: 1 }} />
                  <Typography variant="subtitle2" fontWeight={700} color="success.main">Extracted Form Validated</Typography>
                  <Typography variant="caption" color="text.secondary">Inserting structured visit log to SQLite...</Typography>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default AIChat;
