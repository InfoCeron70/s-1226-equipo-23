import { create } from 'zustand';
import { MOCK_USERS_BY_ROLE, mockGuestUser } from '../data/mockData';
import { getAuthToken } from '../services/apiClient';
import {
  getMockCurrentUserRole,
  isUsingMocks,
  login as apiLogin,
  logout as apiLogout,
  register as apiRegister,
  setMockCurrentUserRole,
  type LoginPayload,
  type RegisterPayload,
} from '../services/codevibeApi';
import type { User, UserRole } from '../types';

export const MIN_BPM = 60;
export const MAX_BPM = 180;

export const DEFAULT_CODE = `// CodeVibe Live Session — 120 BPM
stack(
  sound("bd*4"),
  sound("~ cp ~ cp"),
  sound("hh*8").gain(0.4),
  note("c2 c2 eb2 g2").sound("sawtooth").lpf(900)
)`;

export type AuthModalMode = 'login' | 'register';

function getInitialUser(): User {
  if (isUsingMocks()) {
    const role = getMockCurrentUserRole();
    const mockProfile = MOCK_USERS_BY_ROLE[role];
    return {
      ...mockProfile,
      badges: mockProfile.badges.map((badge) => ({ ...badge })),
    };
  }
  return { ...mockGuestUser, badges: [] };
}

export interface AppState {
  isPlaying: boolean;
  bpm: number;
  code: string;
  currentUser: User;
  isAuthReady: boolean;
  isAuthModalOpen: boolean;
  authModalMode: AuthModalMode;
  play: () => void;
  stop: () => void;
  togglePlay: () => void;
  setBpm: (bpm: number) => void;
  setCode: (code: string) => void;
  setCurrentUser: (user: User) => void;
  setAuthReady: (ready: boolean) => void;
  setMockRole: (role: UserRole) => void;
  openAuthModal: (mode?: AuthModalMode) => void;
  closeAuthModal: () => void;
  loginWithCredentials: (payload: LoginPayload) => Promise<User>;
  registerAccount: (payload: RegisterPayload) => Promise<User>;
  logout: () => void;
}

export const useAppStore = create<AppState>((set) => ({
  isPlaying: false,
  bpm: 120,
  code: DEFAULT_CODE,
  currentUser: getInitialUser(),
  isAuthReady: isUsingMocks() || !getAuthToken(),
  isAuthModalOpen: false,
  authModalMode: 'login',

  play: () => set({ isPlaying: true }),
  stop: () => set({ isPlaying: false }),
  togglePlay: () => set((state) => ({ isPlaying: !state.isPlaying })),

  setBpm: (bpm) =>
    set((state) => {
      if (!Number.isFinite(bpm)) return state;
      const clampedBpm = Math.min(MAX_BPM, Math.max(MIN_BPM, Math.round(bpm)));
      return { bpm: clampedBpm };
    }),

  setCode: (code) => set({ code }),

  setCurrentUser: (user) => set({ currentUser: user }),

  setAuthReady: (ready) => set({ isAuthReady: ready }),

  setMockRole: (role) => {
    setMockCurrentUserRole(role);
    const nextProfile = MOCK_USERS_BY_ROLE[role];
    set({
      currentUser: {
        ...nextProfile,
        badges: nextProfile.badges.map((badge) => ({ ...badge })),
      },
      isAuthReady: true,
    });
  },

  openAuthModal: (mode = 'login') =>
    set({ isAuthModalOpen: true, authModalMode: mode }),

  closeAuthModal: () => set({ isAuthModalOpen: false }),

  loginWithCredentials: async (payload) => {
    const { user } = await apiLogin(payload);
    set({
      currentUser: user,
      isAuthReady: true,
      isAuthModalOpen: false,
    });
    return user;
  },

  registerAccount: async (payload) => {
    const { user } = await apiRegister(payload);
    set({
      currentUser: user,
      isAuthReady: true,
      isAuthModalOpen: false,
    });
    return user;
  },

  logout: () => {
    apiLogout();
    set({
      currentUser: { ...mockGuestUser, badges: [] },
      isAuthReady: true,
    });
  },
}));
