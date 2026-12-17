import { create } from 'zustand';

export const MIN_BPM = 60;
export const MAX_BPM = 180;

export const DEFAULT_CODE = `// CodeVibe Live Session — 120 BPM
stack(
  sound("bd*4"),
  sound("~ cp ~ cp"),
  sound("hh*8").gain(0.4),
  note("c2 c2 eb2 g2").sound("sawtooth").lpf(900)
)`;

export interface AppState {
  isPlaying: boolean;
  bpm: number;
  code: string;
  play: () => void;
  stop: () => void;
  togglePlay: () => void;
  setBpm: (bpm: number) => void;
  setCode: (code: string) => void;
}

export const useAppStore = create<AppState>((set) => ({
  isPlaying: false,
  bpm: 120,
  code: DEFAULT_CODE,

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
}));
