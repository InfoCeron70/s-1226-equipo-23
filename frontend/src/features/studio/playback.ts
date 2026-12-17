import { audioEngine } from '../../services/audioEngine';
import { useAppStore } from '../../store/useAppStore';
import type { StudioLogTone } from './types';

export type StudioLogger = (message: string, tone: StudioLogTone) => void;

let pendingStart: Promise<void> | null = null;

export function startStudioPlayback(onLog?: StudioLogger): Promise<void> {
  if (pendingStart) {
    return pendingStart;
  }

  pendingStart = (async () => {
    const { code, bpm, play, stop } = useAppStore.getState();

    try {
      const parsed = await audioEngine.start(code, bpm);
      play();
      onLog?.(`▶ Reproduciendo a ${bpm} BPM (${parsed.summary}).`, 'play');
    } catch (error) {
      audioEngine.stop();
      stop();
      const message =
        error instanceof Error
          ? error.message
          : 'Error inesperado al iniciar el motor de audio.';
      onLog?.(`✖ ${message}`, 'error');
    } finally {
      pendingStart = null;
    }
  })();

  return pendingStart;
}

export function stopStudioPlayback(onLog?: StudioLogger): void {
  audioEngine.stop();
  useAppStore.getState().stop();
  onLog?.('■ Reproducción detenida.', 'stop');
}
