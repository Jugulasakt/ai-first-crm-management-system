import React, { useState, useEffect, useRef } from 'react';
import { Box, Typography, TextField, Button, Chip, Avatar, CircularProgress, Divider, Paper, IconButton, Tooltip, Alert, Tabs, Tab } from '@mui/material';
import Send from '@mui/icons-material/Send';
import Mic from '@mui/icons-material/Mic';
import Refresh from '@mui/icons-material/Refresh';
import Assignment from '@mui/icons-material/Assignment';
import Person from '@mui/icons-material/Person';
import Assistant from '@mui/icons-material/Assistant';
import CheckCircle from '@mui/icons-material/CheckCircle';
import Info from '@mui/icons-material/Info';
import ReactMarkdown from 'react-markdown';
import { useDispatch, useSelector } from 'react-redux';
import { chatStart, chatSuccess, chatFailure, resetChatState } from '../../store/chatSlice';
import api from '../../services/api';

const AIChatPanel = () => {
  const dispatch = useDispatch();
  const { messages, crmData, missingFields, agentAction, loading } = useSelector((state) => state.chat);

  const [sessionId] = useState(`session_${Math.random().toString(36).substr(2, 9)}`);
  const [message, setMessage] = useState('');
  const [recording, setRecording] = useState(false);
  const [activeTab, setActiveTab] = useState(0);
  const [infoAlert, setInfoAlert] = useState('Chat naturally to log your visit. E.g. "I met Dr. Kumar today at Apollo Hospital. Discussed Lipitor."');
  
  const chatEndRef = useRef(null);

  // Initialize session
  const initSession = async (reset = false) => {
    try {
      dispatch(chatStart());
      if (reset) {
        await api.post(`/ai/session/${sessionId}/reset`);
        dispatch(resetChatState());
        setInfoAlert('Chat session thread has been reset.');
      }
      const res = await api.get(`/ai/session/${sessionId}`);
      dispatch(chatSuccess(res.data));
    } catch (e) {
      console.error(e);
      dispatch(chatFailure(e.message));
    }
  };

  useEffect(() => {
    initSession();
  }, [sessionId]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (textToSend = '') => {
    const text = textToSend || message;
    if (!text.trim()) return;

    setMessage('');
    dispatch(chatStart());

    try {
      const res = await api.post('/ai/chat', {
        session_id: sessionId,
        message: text
      });
      dispatch(chatSuccess(res.data));
      
      if (res.data.agent_action === 'saved') {
        setInfoAlert('Visit log compiled and saved to CRM database!');
      } else if (res.data.missing_fields.length > 0) {
        setInfoAlert(`Visit logging: ${res.data.missing_fields.length} fields remaining.`);
      }
    } catch (e) {
      console.error(e);
      dispatch(chatFailure(e.message));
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
    <Box 
      sx={{ 
        width: 380, 
        height: '100%', 
        display: 'flex', 
        flexDirection: 'column', 
        bgcolor: 'background.paper',
        borderLeft: '1px solid',
        borderColor: 'divider',
        backdropFilter: 'blur(16px)',
        zIndex: (theme) => theme.zIndex.drawer - 1,
      }}
    >
      {/* Header */}
      <Box p={2} display="flex" justifyContent="space-between" alignItems="center" borderBottom="1px solid" borderColor="divider">
        <Typography variant="subtitle1" fontWeight={800} display="flex" alignItems="center" gap={1}>
          <Assistant color="primary" /> AI Visit Logger
        </Typography>
        <Tooltip title="Reset Thread">
          <IconButton size="small" onClick={() => initSession(true)}>
            <Refresh fontSize="small" />
          </IconButton>
        </Tooltip>
      </Box>

      {/* Tabs */}
      <Tabs 
        value={activeTab} 
        onChange={(e, val) => setActiveTab(val)} 
        variant="fullWidth" 
        sx={{ borderBottom: '1px solid', borderColor: 'divider', minHeight: 40 }}
      >
        <Tab label="Chat Dialogue" sx={{ minHeight: 40, fontSize: 12, fontWeight: 700 }} />
        <Tab 
          label={
            <Box display="flex" alignItems="center" gap={0.5}>
              Live Extraction
              {missingFields.length > 0 && (
                <Chip label={missingFields.length} size="small" color="error" sx={{ height: 16, fontSize: 10, px: 0.5 }} />
              )}
            </Box>
          } 
          sx={{ minHeight: 40, fontSize: 12, fontWeight: 700 }} 
        />
      </Tabs>

      {/* Message Info alert */}
      {infoAlert && (
        <Box px={2} pt={1.5}>
          <Alert 
            severity={agentAction === 'saved' ? 'success' : 'info'} 
            icon={<Info fontSize="small" />}
            sx={{ py: 0.5, px: 1, borderRadius: 2, fontSize: 11, '& .MuiAlert-icon': { mr: 1, display: 'flex', alignItems: 'center' } }}
          >
            {infoAlert}
          </Alert>
        </Box>
      )}

      {/* Content Area */}
      <Box sx={{ flexGrow: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        {activeTab === 0 ? (
          /* Chat Dialogue View */
          <>
            <Box sx={{ flexGrow: 1, overflowY: 'auto', p: 2, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
              {messages.map((m, idx) => {
                const isUser = m.role === 'user';
                return (
                  <Box 
                    key={idx} 
                    display="flex" 
                    justifyContent={isUser ? 'flex-end' : 'flex-start'} 
                    gap={1}
                  >
                    {!isUser && (
                      <Avatar sx={{ bgcolor: 'secondary.main', width: 28, height: 28 }}>
                        <Assistant sx={{ fontSize: 16 }} />
                      </Avatar>
                    )}
                    <Paper 
                      sx={{ 
                        p: 1.5, 
                        maxWidth: '80%', 
                        borderRadius: isUser ? '12px 12px 0px 12px' : '0px 12px 12px 12px',
                        bgcolor: isUser ? 'primary.main' : 'rgba(255, 255, 255, 0.03)',
                        color: isUser ? 'primary.contrastText' : 'text.primary',
                        border: isUser ? 'none' : '1px solid rgba(255,255,255,0.06)'
                      }}
                    >
                      <ReactMarkdown components={{ p: ({node, ...props}) => <p style={{ margin: 0, fontSize: 13, lineHeight: '1.4' }} {...props} /> }}>{m.content}</ReactMarkdown>
                    </Paper>
                    {isUser && (
                      <Avatar sx={{ bgcolor: 'primary.dark', width: 28, height: 28 }}>
                        <Person sx={{ fontSize: 16 }} />
                      </Avatar>
                    )}
                  </Box>
                );
              })}
              
              {loading && (
                <Box display="flex" gap={1} alignItems="center">
                  <Avatar sx={{ bgcolor: 'secondary.main', width: 28, height: 28 }}>
                    <Assistant sx={{ fontSize: 16 }} />
                  </Avatar>
                  <Paper sx={{ p: 1.5, bgcolor: 'rgba(255, 255, 255, 0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
                    <Box display="flex" gap={0.5}>
                      <Box className="glow-indicator" sx={{ width: 5, height: 5, bgcolor: 'text.secondary', borderRadius: '50%' }} />
                      <Box className="glow-indicator" sx={{ width: 5, height: 5, bgcolor: 'text.secondary', borderRadius: '50%', animationDelay: '0.2s' }} />
                      <Box className="glow-indicator" sx={{ width: 5, height: 5, bgcolor: 'text.secondary', borderRadius: '50%', animationDelay: '0.4s' }} />
                    </Box>
                  </Paper>
                </Box>
              )}
              <div ref={chatEndRef} />
            </Box>

            <Divider />
            
            {/* Input Box */}
            <Box p={1.5} display="flex" gap={1} alignItems="center" sx={{ bgcolor: 'rgba(0,0,0,0.05)' }}>
              <Tooltip title="Voice Input">
                <IconButton 
                  color={recording ? 'error' : 'secondary'} 
                  onClick={handleVoiceInput}
                  size="small"
                >
                  <Mic fontSize="small" />
                </IconButton>
              </Tooltip>
              
              <TextField
                fullWidth
                size="small"
                placeholder={recording ? 'Listening...' : 'Log visit details...'}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                disabled={recording}
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: 3 } }}
              />
              
              <Button 
                variant="contained" 
                onClick={() => handleSend()}
                sx={{ borderRadius: 3, height: 40, minWidth: 40, p: 0 }}
              >
                <Send sx={{ fontSize: 18 }} />
              </Button>
            </Box>
          </>
        ) : (
          /* Live Extraction View */
          <Box sx={{ flexGrow: 1, overflowY: 'auto', p: 2, display: 'flex', flexDirection: 'column', gap: 2 }}>
            <Typography variant="subtitle2" fontWeight={700} display="flex" alignItems="center" gap={1} mb={1}>
              <Assignment fontSize="small" color="secondary" /> Extracted Parameters
            </Typography>

            <Box display="flex" flexDirection="column" gap={1.5}>
              <Box p={1} borderRadius={2} bgcolor="rgba(255,255,255,0.01)" border="1px solid" borderColor="divider">
                <Typography variant="caption" color="text.secondary">HCP Profile Name</Typography>
                <Typography variant="body2" fontWeight={600} color={crmData.doctor_name ? 'success.main' : 'error.main'}>
                  {crmData.doctor_name || '❌ Missing field'}
                </Typography>
              </Box>
              
              <Box p={1} borderRadius={2} bgcolor="rgba(255,255,255,0.01)" border="1px solid" borderColor="divider">
                <Typography variant="caption" color="text.secondary">Hospital/Clinic Name</Typography>
                <Typography variant="body2" fontWeight={600} color={crmData.hospital ? 'success.main' : 'error.main'}>
                  {crmData.hospital || '❌ Missing field'}
                </Typography>
              </Box>

              <Box p={1} borderRadius={2} bgcolor="rgba(255,255,255,0.01)" border="1px solid" borderColor="divider">
                <Typography variant="caption" color="text.secondary">Specialization</Typography>
                <Typography variant="body2" fontWeight={600}>
                  {crmData.specialization || 'N/A'}
                </Typography>
              </Box>

              <Box p={1} borderRadius={2} bgcolor="rgba(255,255,255,0.01)" border="1px solid" borderColor="divider">
                <Typography variant="caption" color="text.secondary">Products Discussed</Typography>
                <Box display="flex" flexWrap="wrap" gap={0.5} mt={0.5}>
                  {crmData.products_discussed && crmData.products_discussed.length > 0 ? (
                    crmData.products_discussed.map((p) => (
                      <Chip key={p} label={p} size="small" color="primary" sx={{ height: 20, fontSize: 11 }} />
                    ))
                  ) : (
                    <Typography variant="body2" color="error.main" fontWeight={600}>❌ Missing field</Typography>
                  )}
                </Box>
              </Box>

              <Box p={1} borderRadius={2} bgcolor="rgba(255,255,255,0.01)" border="1px solid" borderColor="divider">
                <Typography variant="caption" color="text.secondary">Competitor Products</Typography>
                <Box display="flex" flexWrap="wrap" gap={0.5} mt={0.5}>
                  {crmData.competitor_products && crmData.competitor_products.length > 0 ? (
                    crmData.competitor_products.map((c) => (
                      <Chip key={c} label={c} size="small" variant="outlined" color="warning" sx={{ height: 20, fontSize: 11 }} />
                    ))
                  ) : (
                    <Typography variant="caption" color="text.secondary">None detected</Typography>
                  )}
                </Box>
              </Box>

              <Box p={1} borderRadius={2} bgcolor="rgba(255,255,255,0.01)" border="1px solid" borderColor="divider">
                <Typography variant="caption" color="text.secondary">Doctor Sentiment</Typography>
                <Box mt={0.5}>
                  <Chip 
                    label={crmData.doctor_sentiment || 'Neutral'} 
                    size="small" 
                    color={crmData.doctor_sentiment === 'Positive' ? 'success' : crmData.doctor_sentiment === 'Negative' ? 'error' : 'default'}
                    sx={{ height: 20, fontSize: 11 }}
                  />
                </Box>
              </Box>

              <Box p={1} borderRadius={2} bgcolor="rgba(255,255,255,0.01)" border="1px solid" borderColor="divider">
                <Typography variant="caption" color="text.secondary">Next Follow-Up Plan</Typography>
                <Typography variant="body2" fontWeight={600}>
                  {crmData.next_follow_up_date ? crmData.next_follow_up_date.slice(0, 10) : 'Standard 14-days auto schedule'}
                </Typography>
              </Box>
            </Box>

            {agentAction === 'confirm_save' && (
              <Box mt={2} p={1.5} bgcolor="rgba(74, 222, 128, 0.08)" border="1px dashed" borderColor="success.main" borderRadius={2} textAlign="center">
                <CheckCircle color="success" sx={{ fontSize: 24, mb: 0.5 }} />
                <Typography variant="body2" fontWeight={700} color="success.main">Form Validated</Typography>
                <Typography variant="caption" color="text.secondary">All mandatory fields logged successfully.</Typography>
              </Box>
            )}
          </Box>
        )}
      </Box>
    </Box>
  );
};

export default AIChatPanel;
