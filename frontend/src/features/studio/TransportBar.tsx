import { useEffect, useRef, useState } from 'react';
import { Minus, Pause, Play, Plus, Sparkles, Square } from 'lucide-react';
import { audioEngine } from '../../services/audioEngine';
import { MAX_BPM, MIN_BPM, useAppStore } from '../../store/useAppStore';
import {
  startStudioPlayback,
  stopStudioPlayback,
  type StudioLogger,
} from './playback';

export interface TransportBarProps {
  onLog?: StudioLogger;
  isAssistantOpen?: boolean;
  onToggleAssistant?: () => void;
}

export function TransportBar({
  onLog,
  isAssistantOpen = false,
  onToggleAssistant,
}: TransportBarProps) {
  const isPlaying = useAppStore((state) => state.isPlaying);
  const bpm = useAppStore((state) => state.bpm);
  const setBpm = useAppStore((state) => state.setBpm);

  const [bpmDraft, setBpmDraft] = useState(String(bpm));
  const [isEditingBpm, setIsEditingBpm] = useState(false);
  const [isStartingAudio, setIsStartingAudio] = useState(false);

  const bpmLogTimerRef = useRef<number | null>(null);
  const lastLoggedBpmRef = useRef(bpm);

  useEffect(() => {
    return () => {
      if (bpmLogTimerRef.current !== null) {
        window.clearTimeout(bpmLogTimerRef.current);
      }
    };
  }, []);

  const scheduleBpmLog = (nextBpm: number) => {
    if (bpmLogTimerRef.current !== null) {
      window.clearTimeout(bpmLogTimerRef.current);
    }
    bpmLogTimerRef.current = window.setTimeout(() => {
      if (nextBpm === lastLoggedBpmRef.current) return;
      lastLoggedBpmRef.current = nextBpm;
      onLog?.(`♩ BPM ajustado a ${nextBpm}.`, 'bpm');
    }, 220);
  };

  const applyBpm = (nextBpm: number) => {
    if (!Number.isFinite(nextBpm)) return;
    const clamped = Math.min(MAX_BPM, Math.max(MIN_BPM, Math.round(nextBpm)));
    setBpm(clamped);
    if (isPlaying) {
      audioEngine.updateBpm(clamped);
    }
    scheduleBpmLog(clamped);
  };

  const handleTogglePlay = async () => {
    if (isPlaying) {
      stopStudioPlayback(onLog);
      return;
    }

    if (isStartingAudio) return;
    setIsStartingAudio(true);

    try {
      await startStudioPlayback(onLog);
    } finally {
      setIsStartingAudio(false);
    }
  };

  const handleStop = () => {
    stopStudioPlayback(onLog);
  };

  const handleBpmInputChange = (value: string) => {
    setBpmDraft(value);
    const parsed = Number(value);
    if (
      value.trim() !== '' &&
      Number.isFinite(parsed) &&
      parsed >= MIN_BPM &&
      parsed <= MAX_BPM
    ) {
      applyBpm(parsed);
    }
  };

  const commitBpmDraft = () => {
    setIsEditingBpm(false);
    const parsed = Number(bpmDraft);
    if (bpmDraft.trim() === '' || !Number.isFinite(parsed)) {
      setBpmDraft(String(bpm));
      return;
    }
    const clamped = Math.min(MAX_BPM, Math.max(MIN_BPM, Math.round(parsed)));
    applyBpm(clamped);
    setBpmDraft(String(clamped));
  };

  return (
    <div className="daw-panel relative flex flex-wrap items-center justify-between gap-3 px-4 py-3">
      {/* Controles principales de transporte */}
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => void handleTogglePlay()}
          disabled={isStartingAudio}
          aria-pressed={isPlaying}
          className={[
            'inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold transition-all cursor-pointer disabled:cursor-wait disabled:opacity-70',
            isPlaying
              ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300 shadow-[0_0_16px_rgb(16_185_129_/_0.22)] hover:bg-emerald-500/25'
              : 'border-zinc-700 bg-zinc-900 text-zinc-100 hover:border-emerald-500/50 hover:bg-emerald-500/10 hover:text-emerald-300',
          ].join(' ')}
        >
          {isPlaying ? (
            <>
              <Pause className="h-4 w-4 fill-current" />
              <span>Pausar</span>
            </>
          ) : (
            <>
              <Play className="h-4 w-4 fill-current" />
              <span>{isStartingAudio ? 'Iniciando...' : 'Play'}</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={handleStop}
          disabled={!isPlaying}
          className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900/90 px-3.5 py-2 text-sm font-medium text-zinc-200 transition-colors hover:border-zinc-600 hover:text-zinc-100 disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
        >
          <Square className="h-4 w-4 fill-current" />
          <span>Stop</span>
        </button>

        {/* Divisor vertical */}
        <span
          aria-hidden="true"
          className="hidden h-6 w-px bg-zinc-800 sm:inline-block"
        />

        {/* Control de BPM */}
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-950/80 px-3 py-1.5">
          <span className="text-xs font-semibold tracking-wider text-zinc-300 uppercase">
            BPM
          </span>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => applyBpm(bpm - 1)}
              disabled={bpm <= MIN_BPM}
              aria-label="Disminuir BPM"
              className="rounded p-1 text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-cyan-400 disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>

            <input
              type="number"
              min={MIN_BPM}
              max={MAX_BPM}
              value={isEditingBpm ? bpmDraft : String(bpm)}
              aria-label="Valor de BPM"
              onFocus={() => {
                setBpmDraft(String(bpm));
                setIsEditingBpm(true);
              }}
              onChange={(e) => handleBpmInputChange(e.target.value)}
              onBlur={commitBpmDraft}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  commitBpmDraft();
                  e.currentTarget.blur();
                }
              }}
              className="w-14 rounded border border-zinc-700 bg-zinc-900 px-1.5 py-0.5 text-center font-mono text-sm font-semibold text-cyan-300 focus:border-cyan-400/60 focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
            />

            <button
              type="button"
              onClick={() => applyBpm(bpm + 1)}
              disabled={bpm >= MAX_BPM}
              aria-label="Aumentar BPM"
              className="rounded p-1 text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-cyan-400 disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>

          <input
            type="range"
            min={MIN_BPM}
            max={MAX_BPM}
            value={bpm}
            onChange={(e) => applyBpm(Number(e.target.value))}
            aria-label="Ajustar BPM con deslizador"
            className="hidden w-24 cursor-pointer accent-cyan-400 sm:block"
          />
        </div>
      </div>

      {/* Estado de transporte y botón Asistente IA */}
      <div className="flex flex-wrap items-center gap-3">
        <div
          role="status"
          aria-live="polite"
          className={[
            'inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
            isPlaying
              ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
              : 'border-zinc-700/80 bg-zinc-900/80 text-zinc-300',
          ].join(' ')}
        >
          <span
            aria-hidden="true"
            className={[
              'h-2 w-2 rounded-full',
              isPlaying
                ? 'animate-pulse bg-emerald-400 shadow-[0_0_8px_#10b981]'
                : 'bg-zinc-400',
            ].join(' ')}
          />
          <span>{isPlaying ? `Reproduciendo · ${bpm} BPM` : 'Detenido'}</span>
        </div>

        <button
          type="button"
          onClick={onToggleAssistant}
          aria-expanded={isAssistantOpen}
          aria-haspopup="dialog"
          className={[
            'inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-sm font-medium transition-all cursor-pointer',
            isAssistantOpen
              ? 'border-violet-400 bg-violet-500/25 text-violet-100 shadow-[0_0_16px_rgb(168_85_247_/_0.3)]'
              : 'border-violet-500/40 bg-violet-500/15 text-violet-200 hover:border-violet-400/70 hover:bg-violet-500/25 hover:shadow-[0_0_16px_rgb(168_85_247_/_0.2)]',
          ].join(' ')}
        >
          <Sparkles className="h-4 w-4 text-violet-300" />
          <span>Asistente IA</span>
        </button>
      </div>
    </div>
  );
}
