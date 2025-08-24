// src/store/slices/scuSlice.ts
import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';
import { SCUV11Client } from '../../api/scuV11Client';
import type {
  ResourceRequirementsV11,
  SCUResponseV11,
  SCUCalculationViewModel,
} from '../../types/scuV11';

const client = new SCUV11Client();

export interface SCUState {
  loading: boolean;
  lastError?: string;
  request?: ResourceRequirementsV11;
  result?: SCUCalculationViewModel;
}

const initialState: SCUState = {
  loading: false,
};

function toScuCalculation(resp: SCUResponseV11): SCUCalculationViewModel {
  return {
    base: resp.baseScuV1,
    effective: resp.effectiveScuV1,
    components: resp.components ?? {},
    coeffVersion: resp.coeffVersion,
    specVersion: resp.specVersion,
    wem: resp.wem,
    sf: resp.sf,
  };
}

export const calculateScuV11 = createAsyncThunk<
  { request: ResourceRequirementsV11; response: SCUResponseV11 },
  ResourceRequirementsV11
>('scu/calcV11', async (req) => {
  const response = await client.calculateSCU(req);
  return { request: req, response };
});

const scuSlice = createSlice({
  name: 'scu',
  initialState,
  reducers: {
    setRequest(state, action: PayloadAction<ResourceRequirementsV11>) {
      state.request = action.payload;
    },
    reset(state) {
      state.loading = false;
      state.lastError = undefined;
      state.result = undefined;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(calculateScuV11.pending, (state) => {
        state.loading = true;
        state.lastError = undefined;
      })
      .addCase(calculateScuV11.fulfilled, (state, action) => {
        state.loading = false;
        state.lastError = undefined;
        state.request = action.payload.request;
        state.result = toScuCalculation(action.payload.response);
      })
      .addCase(calculateScuV11.rejected, (state, action) => {
        state.loading = false;
        state.lastError = action.error?.message || 'Calculation failed';
      });
  },
});

export const { setRequest, reset } = scuSlice.actions;
export default scuSlice.reducer;

// Selectors
export const selectSCULoading = (s: { scu: SCUState }) => s.scu.loading;
export const selectSCUError = (s: { scu: SCUState }) => s.scu.lastError;
export const selectSCUResult = (s: { scu: SCUState }) => s.scu.result;
export const selectSCURequest = (s: { scu: SCUState }) => s.scu.request;