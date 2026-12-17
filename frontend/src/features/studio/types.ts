export type StudioLogTone = 'play' | 'stop' | 'bpm' | 'error' | 'info';

export interface StudioLogEntry {
  id: string;
  timestamp: string;
  message: string;
  tone: StudioLogTone;
}
