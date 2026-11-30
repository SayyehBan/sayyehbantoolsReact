import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export interface CreateAuthSliceConfig {
  authEnabled: boolean;
  tokenStorageKey: string;
  userStorageKey: string;
  guestUser?: Record<string, any>;
}

export interface AuthState {
  authEnabled: boolean;
  isAuthenticated: boolean;
  token: string | null;
  user: Record<string, any> | null;
}

export function createAuthSlice(config: CreateAuthSliceConfig) {
  const {
    authEnabled,
    tokenStorageKey,
    userStorageKey,
    guestUser = { username: 'Guest Admin', role: 'Preview' },
  } = config;

  const savedToken =
    typeof window !== 'undefined' ? window.localStorage.getItem(tokenStorageKey) || null : null;

  const readSavedUser = () => {
    if (typeof window === 'undefined') return null;
    try {
      const raw = window.localStorage.getItem(userStorageKey);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  };

  const savedUser = readSavedUser();

  const initialState: AuthState = {
    authEnabled,
    isAuthenticated: !authEnabled || Boolean(savedToken),
    token: savedToken,
    user: savedUser || (authEnabled ? null : guestUser),
  };

  return createSlice({
    name: 'auth',
    initialState,
    reducers: {
      setCredentials: (
        state,
        action: PayloadAction<{ token?: string | null; user?: Record<string, any> | null } | undefined>
      ) => {
        const { token, user } = action.payload || {};
        state.token = token || null;
        state.user = user || null;
        state.isAuthenticated = Boolean(token) || !state.authEnabled;
        if (typeof window !== 'undefined') {
          if (token) window.localStorage.setItem(tokenStorageKey, token);
          else window.localStorage.removeItem(tokenStorageKey);
          if (user) window.localStorage.setItem(userStorageKey, JSON.stringify(user));
          else window.localStorage.removeItem(userStorageKey);
        }
      },
      logout: (state) => {
        state.token = null;
        state.user = state.authEnabled ? null : guestUser;
        state.isAuthenticated = !state.authEnabled;
        if (typeof window !== 'undefined') {
          window.localStorage.removeItem(tokenStorageKey);
          window.localStorage.removeItem(userStorageKey);
        }
      },
    },
  });
}
