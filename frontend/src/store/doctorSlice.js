import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  doctors: [],
  recommendations: [],
  selectedDoctor: null,
  loading: false,
  error: null,
};

const doctorSlice = createSlice({
  name: 'doctors',
  initialState,
  reducers: {
    fetchStart(state) {
      state.loading = true;
      state.error = null;
    },
    fetchDoctorsSuccess(state, action) {
      state.loading = false;
      state.doctors = action.payload;
    },
    fetchRecommendationsSuccess(state, action) {
      state.loading = false;
      state.recommendations = action.payload;
    },
    fetchDoctorDetailSuccess(state, action) {
      state.loading = false;
      state.selectedDoctor = action.payload;
    },
    createDoctorSuccess(state, action) {
      state.loading = false;
      state.doctors.unshift(action.payload);
    },
    fetchFailure(state, action) {
      state.loading = false;
      state.error = action.payload;
    },
  },
});

export const {
  fetchStart,
  fetchDoctorsSuccess,
  fetchRecommendationsSuccess,
  fetchDoctorDetailSuccess,
  createDoctorSuccess,
  fetchFailure,
} = doctorSlice.actions;
export default doctorSlice.reducer;
