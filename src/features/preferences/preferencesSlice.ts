import { createSlice } from '@reduxjs/toolkit';

interface PreferencesState {
  mapStyle: 'light' | 'dark' | 'satellite';
}

const initialState: PreferencesState = {
  mapStyle: 'light',
};

const preferencesSlice = createSlice({
  name: 'preferences',
  initialState,
  reducers: {
    toggleMapStyle(state) {
      const order: PreferencesState['mapStyle'][] = ['light', 'dark', 'satellite'];
      const idx = order.indexOf(state.mapStyle);
      state.mapStyle = order[(idx + 1) % order.length];
    },
    setMapStyle(state, action: { payload: PreferencesState['mapStyle'] }) {
      state.mapStyle = action.payload;
    },
  },
});

export const { toggleMapStyle, setMapStyle } = preferencesSlice.actions;
export default preferencesSlice.reducer;
