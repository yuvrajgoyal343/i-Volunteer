import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { todayStr } from '../services/api';
import { dedupeDonations } from '../utils/printableExport';

const DONATIONS_STORAGE_KEY = 'ivolunteer_donations_v2';

function readStoredDonations() {
  try {
    const raw = localStorage.getItem(DONATIONS_STORAGE_KEY) || localStorage.getItem('ivolunteer_mock_donations_v2');
    if (!raw) return [];

    const donations = JSON.parse(raw);
    if (!Array.isArray(donations)) {
      return [];
    }
    return donations;
  } catch {
    return [];
  }
}

function writeStoredDonations(donations) {
  const serialized = JSON.stringify(donations);
  try {
    localStorage.setItem(DONATIONS_STORAGE_KEY, serialized);
  } catch (error) {
    throw new Error(error?.message || 'Unable to save donation to browser storage. Please ensure storage is enabled and not full.');
  }
  try {
    localStorage.setItem('ivolunteer_mock_donations_v2', serialized);
  } catch {
    try {
      localStorage.removeItem('ivolunteer_mock_donations_v2');
    } catch {
      // Ignore cleanup errors for legacy mirror key
    }
  }
}

export const loadDonations = createAsyncThunk(
  'donations/load',
  async (userId, { rejectWithValue }) => {
    try {
      const userDonations = dedupeDonations(
        readStoredDonations().filter(donation => donation.userId === userId)
      );
      return userDonations.sort(
        (a, b) => new Date(b.date || 0) - new Date(a.date || 0) || (b.id || 0) - (a.id || 0)
      );
    } catch (error) {
      return rejectWithValue(error.message || 'Failed to load saved donations.');
    }
  }
);

export const createDonation = createAsyncThunk(
  'donations/create',
  async (donation, { rejectWithValue }) => {
    try {
      const donations = readStoredDonations();
      const date = todayStr();
      const maxId = donations.reduce((max, item) => Math.max(max, Number(item?.id) || 0), 0);
      const id = Math.max(Date.now(), maxId + 1);
      let donationRef = `DON-${id}-${Math.floor(Math.random() * 1000)}`;
      while (donations.some((d) => d.donationRef === donationRef)) {
        donationRef = `DON-${id}-${Math.floor(Math.random() * 10000)}`;
      }
      const savedDonation = {
        ...donation,
        id,
        donationRef,
        status: 'requested',
        date,
        lastUpdated: date
      };

      donations.unshift(savedDonation);
      writeStoredDonations(donations);
      return savedDonation;
    } catch (error) {
      return rejectWithValue(error.message || 'Failed to save the donation.');
    }
  }
);

const donationsSlice = createSlice({
  name: 'donations',
  initialState: {
    items: [],
    userId: null,
    activeLoadRequestId: null,
    status: 'idle',
    error: null
  },
  reducers: {
    clearDonations(state) {
      state.items = [];
      state.userId = null;
      state.activeLoadRequestId = null;
      state.status = 'idle';
      state.error = null;
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadDonations.pending, (state, action) => {
        state.userId = action.meta.arg;
        state.activeLoadRequestId = action.meta.requestId;
        state.status = 'loading';
        state.error = null;
      })
      .addCase(loadDonations.fulfilled, (state, action) => {
        if (state.activeLoadRequestId !== action.meta.requestId || state.userId !== action.meta.arg) {
          return;
        }
        state.items = action.payload;
        state.status = 'succeeded';
      })
      .addCase(loadDonations.rejected, (state, action) => {
        if (state.activeLoadRequestId !== action.meta.requestId || state.userId !== action.meta.arg) {
          return;
        }
        state.status = 'failed';
        state.error = action.payload || action.error.message || 'Failed to load saved donations.';
      })
      .addCase(createDonation.fulfilled, (state, action) => {
        if (state.userId === action.payload.userId) {
          state.items.unshift(action.payload);
        }
      })
      .addCase(createDonation.rejected, (state, action) => {
        state.error = action.payload || action.error.message || 'Failed to save the donation.';
      });
  }
});

export const { clearDonations } = donationsSlice.actions;
export default donationsSlice.reducer;
