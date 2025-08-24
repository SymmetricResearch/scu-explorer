import { configureStore } from '@reduxjs/toolkit';
import scuReducer from './slices/scuSlice';

export const store = configureStore({
  reducer: {
    scu: scuReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;