import { createSlice } from '@reduxjs/toolkit';

interface PreferencesState {
  mapStyle: 'light' | 'satellite';
}

const initialState: PreferencesState = {
  mapStyle: 'light',
};

const preferencesSlice = createSlice({
  name: 'preferences',
  initialState,
  reducers: {
    toggleMapStyle(state) {
      state.mapStyle = state.mapStyle === 'light' ? 'satellite' : 'light';
    },
    setMapStyle(state, action: { payload: 'light' | 'satellite' }) {
      state.mapStyle = action.payload;
    },
  },
});

export const { toggleMapStyle, setMapStyle } = preferencesSlice.actions;
export default preferencesSlice.reducer;
