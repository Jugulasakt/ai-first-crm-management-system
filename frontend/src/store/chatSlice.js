import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  messages: [],
  crmData: {},
  missingFields: [],
  agentAction: 'ask_question',
  loading: false,
  error: null,
};

const chatSlice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    chatStart(state) {
      state.loading = true;
      state.error = null;
    },
    chatSuccess(state, action) {
      state.loading = false;
      state.messages = action.payload.messages;
      state.crmData = action.payload.crm_data;
      state.missingFields = action.payload.missing_fields;
      state.agentAction = action.payload.agent_action;
    },
    chatFailure(state, action) {
      state.loading = false;
      state.error = action.payload;
    },
    resetChatState(state) {
      state.messages = [];
      state.crmData = {};
      state.missingFields = [];
      state.agentAction = 'ask_question';
      state.loading = false;
      state.error = null;
    }
  },
});

export const { chatStart, chatSuccess, chatFailure, resetChatState } = chatSlice.actions;
export default chatSlice.reducer;
