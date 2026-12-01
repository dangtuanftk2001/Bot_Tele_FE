import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface AuthState {
  token: string | null;
  user: any | null;
  isAuthenticated: boolean;
  authChecked: boolean;
}

const initialState: AuthState = {
  token: null,
  user: null,
  isAuthenticated: false,
  authChecked: false,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    loginSuccess: (state, action: PayloadAction<{ token: string; user: any }>) => {
      state.token = action.payload.token;
      state.user = action.payload.user;
      state.isAuthenticated = true;
      state.authChecked = true;
    },
    tokenRefreshed: (state, action: PayloadAction<string | { token: string; user?: any }>) => {
      if (typeof action.payload === 'string') {
        state.token = action.payload;
      } else {
        state.token = action.payload.token;
        if (action.payload.user) {
          state.user = action.payload.user;
        }
      }
      state.isAuthenticated = true;
      state.authChecked = true;
    },
    markAuthChecked: (state) => {
      state.authChecked = true;
    },
    logout: (state) => {
      state.token = null;
      state.user = null;
      state.isAuthenticated = false;
      state.authChecked = true;
      // Dọn sạch key cũ nếu trình duyệt từng lưu ở phiên bản trước
      localStorage.removeItem('token');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('user');
    },
  },
});

export const { loginSuccess, tokenRefreshed, markAuthChecked, logout } = authSlice.actions;
export default authSlice.reducer;
