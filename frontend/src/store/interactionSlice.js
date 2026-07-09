import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  interactions: [],
  selectedInteraction: null,
  followups: [],
  loading: false,
  error: null,
};

const interactionSlice = createSlice({
  name: 'interactions',
  initialState,
  reducers: {
    interactionStart(state) {
      state.loading = true;
      state.error = null;
    },
    fetchInteractionsSuccess(state, action) {
      state.loading = false;
      state.interactions = action.payload;
    },
    fetchInteractionDetailSuccess(state, action) {
      state.loading = false;
      state.selectedInteraction = action.payload;
    },
    fetchFollowUpsSuccess(state, action) {
      state.loading = false;
      state.followups = action.payload;
    },
    logInteractionSuccess(state, action) {
      state.loading = false;
      state.interactions.unshift(action.payload);
    },
    editInteractionSuccess(state, action) {
      state.loading = false;
      state.selectedInteraction = action.payload;
      const index = state.interactions.findIndex(i => i.id === action.payload.id);
      if (index !== -1) {
        state.interactions[index] = action.payload;
      }
    },
    interactionFailure(state, action) {
      state.loading = false;
      state.error = action.payload;
    },
  },
});

export const {
  interactionStart,
  fetchInteractionsSuccess,
  fetchInteractionDetailSuccess,
  fetchFollowUpsSuccess,
  logInteractionSuccess,
  editInteractionSuccess,
  interactionFailure,
} = interactionSlice.actions;
export default interactionSlice.reducer;
