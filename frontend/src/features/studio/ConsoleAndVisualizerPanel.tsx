import { useEffect, useRef, useState } from 'react';
import { Activity, AudioWaveform, Terminal, Trash2 } from 'lucide-react';
import {
  audioEngine,
  type ActiveNoteEvent,
} from '../../services/audioEngine';
import { useAppStore } from '../../store/useAppStore';
import type { StudioLogEntry, StudioLogTone } from './types';

export interface ConsoleAndVisualizerPanelProps {
  logs?: StudioLogEntry[];
  onClearLogs?: () => void;
}

const TONE_CLASS_MAP: Record<StudioLogTone, string> = {
  play: 'text-emerald-400',
  stop: 'text-zinc-300',
  bpm: 'text-cyan-400',
  error: 'text-rose-400',
  info: 'text-violet-300',
};

function drawIdleBaseline(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
): void {
  ctx.clearRect(0, 0, width, height);

  const centerY = height / 2;
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, centerY);
  ctx.lineTo(width, centerY);
  ctx.stroke();

  const barCount = 32;
  const paddingX = 12;
  const usableWidth = Math.max(0, width - paddingX * 2);
  const gap = 4;
  const barWidth = Math.max(2, (usableWidth - gap * (barCount - 1)) / barCount);

  ctx.fillStyle = 'rgba(63, 63, 70, 0.55)';
  for (let i = 0; i < barCount; i += 1) {
    const x = paddingX + i * (barWidth + gap);
    ctx.fillRect(x, height - 10, barWidth, 3);
  }
}

function drawFrequencyFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  data: Float32Array | null,
): void {
  ctx.clearRect(0, 0, width, height);

  const centerY = height / 2;
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.12)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, centerY);
  ctx.lineTo(width, centerY);
  ctx.stroke();

  const barCount = data ? Math.min(36, data.length) : 36;
  const paddingX = 12;
  const paddingY = 10;
  const usableWidth = Math.max(0, width - paddingX * 2);
  const usableHeight = Math.max(12, height - paddingY * 2);
  const gap = 4;
  const barWidth = Math.max(2, (usableWidth - gap * (barCount - 1)) / barCount);

  const gradient = ctx.createLinearGradient(0, paddingY, 0, height - paddingY);
  gradient.addColorStop(0, '#10b981');
  gradient.addColorStop(0.55, '#22d3ee');
  gradient.addColorStop(1, 'rgba(34, 211, 238, 0.2)');

  ctx.save();
  ctx.shadowColor = 'rgba(34, 211, 238, 0.35)';
  ctx.shadowBlur = 8;

  for (let i = 0; i < barCount; i += 1) {
    const dbValue = data ? data[i] : -100;
    const normalized =
      data && Number.isFinite(dbValue)
        ? Math.max(0.06, Math.min(1, (dbValue + 92) / 72))
        : 0.06;

    const barHeight = Math.max(4, normalized * usableHeight);
    const x = paddingX + i * (barWidth + gap);
    const y = height - paddingY - barHeight;

    ctx.fillStyle = gradient;
    ctx.fillRect(x, y, barWidth, barHeight);

    ctx.fillStyle = normalized > 0.72 ? '#34d399' : '#67e8f9';
    ctx.fillRect(x, y, barWidth, 2);
  }

  ctx.restore();
}

const PERCUSSION_NOTES = new Set([
  'BD',
  'SD',
  'CP',
  'HH',
  'OH',
  'RIM',
  'SHK',
]);

const HARMONIC_INSTRUMENTS = new Set([
  'piano',
  'rhodes',
  'pad',
  'choir',
  'dm-strings',
  'dm-brass',
]);

interface ParsedMusicalNote {
  letter: string;
  accidentalGlyph: '' | '♯' | '♭';
  octave: number;
}

const SPANISH_NOTE_NAMES: Record<string, string> = {
  C: 'Do',
  D: 'Re',
  E: 'Mi',
  F: 'Fa',
  G: 'Sol',
  A: 'La',
  B: 'Si',
};

const NON_PITCH_DESCRIPTIONS: Record<string, string> = {
  BD: 'Bombo',
  SD: 'Caja / Snare',
  CP: 'Aplauso / Clap',
  HH: 'Hi-Hat',
  OH: 'Hi-Hat abierto',
  RIM: 'Aro / Rim',
  SHK: 'Shaker',
  VOX: 'Voz sintetizada',
};

function parseMusicalNoteToken(note: string): ParsedMusicalNote | null {
  const match = /^([A-Ga-g])(#|b)?([0-8])$/.exec(note.trim());
  if (!match) {
    return null;
  }
  const [, rawLetter, accidental, rawOctave] = match;
  return {
    letter: rawLetter.toUpperCase(),
    accidentalGlyph: accidental === '#' ? '♯' : accidental === 'b' ? '♭' : '',
    octave: Number(rawOctave),
  };
}

function getOctaveRegister(octave: number): string {
  if (octave <= 2) return 'grave';
  if (octave <= 4) return 'media';
  return 'aguda';
}

/**
 * Convierte alteraciones musicales (# / b) en glifos tipográficos reales (♯ / ♭)
 * únicamente para su visualización en el Monitor de Notas.
 */
function formatMusicalNote(note: string): string {
  const parsed = parseMusicalNoteToken(note);
  if (!parsed) {
    return note;
  }
  return `${parsed.letter}${parsed.accidentalGlyph}${parsed.octave}`;
}

/**
 * Traduce notación americana y eventos de percusión/voz a una descripción
 * didáctica en español con registro de octava.
 */
function describeMusicalNote(note: string): string {
  const normalized = note.trim().toUpperCase();
  const nonPitchLabel = NON_PITCH_DESCRIPTIONS[normalized];
  if (nonPitchLabel) {
    return nonPitchLabel;
  }

  const parsed = parseMusicalNoteToken(note);
  if (!parsed) {
    return normalized;
  }

  const spanishName = SPANISH_NOTE_NAMES[parsed.letter] ?? parsed.letter;
  const register = getOctaveRegister(parsed.octave);
  return `${spanishName}${parsed.accidentalGlyph} ${register} · oct. ${parsed.octave}`;
}

function NoteEventGlyph({ active }: { active: ActiveNoteEvent | null }) {
  if (!active) {
    return (
      <span
        aria-hidden="true"
        className="font-serif text-lg leading-none text-zinc-500"
      >
        𝄞
      </span>
    );
  }

  if (active.note === 'VOX' || active.instrument === 'speak') {
    return (
      <AudioWaveform
        aria-hidden="true"
        className="h-4 w-4 shrink-0 text-cyan-300"
      />
    );
  }

  if (
    PERCUSSION_NOTES.has(active.note) ||
    active.instrument === 'drums' ||
    active.instrument === 'dm-snare'
  ) {
    return (
      <span
        aria-hidden="true"
        className="font-sans text-base leading-none text-cyan-300"
      >
        ♩
      </span>
    );
  }

  const melodicGlyph = HARMONIC_INSTRUMENTS.has(active.instrument) ? '♫' : '♪';

  return (
    <span
      aria-hidden="true"
      className="font-sans text-lg leading-none text-cyan-400"
    >
      {melodicGlyph}
    </span>
  );
}

function LiveNoteMonitorView({
  active,
  history,
  isPlaying,
}: {
  active: ActiveNoteEvent | null;
  history: readonly ActiveNoteEvent[];
  isPlaying: boolean;
}) {
  const displayNote = active ? formatMusicalNote(active.note) : '—';
  const noteDescription = active ? describeMusicalNote(active.note) : null;

  return (
    <div
      aria-label="Monitor de notas en tiempo real"
      className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800/90 bg-zinc-900/55 px-4 py-2.5"
    >
      <div className="flex items-center gap-3">
        <div
          title={
            active
              ? `${displayNote} (${noteDescription}) · ${active.instrument}`
              : 'Monitor de notas en reposo'
          }
          className={[
            'flex h-12 min-w-16 items-center justify-center gap-1.5 rounded-lg border px-3 font-mono text-xl font-bold tracking-tight transition-colors',
            active
              ? 'border-cyan-400/50 bg-cyan-400/10 text-cyan-200 shadow-[0_0_14px_rgb(34_211_238_/_0.18)]'
              : 'border-zinc-800 bg-zinc-950 text-zinc-400',
          ].join(' ')}
        >
          <NoteEventGlyph active={active} />
          <span>{displayNote}</span>
        </div>

        <div className="min-w-0">
          <p className="text-xs font-medium tracking-wider text-zinc-400 uppercase">
            Nota activa
          </p>
          <p
            className={[
              'truncate font-mono text-xs font-semibold',
              active ? 'text-emerald-300' : 'text-zinc-300',
            ].join(' ')}
          >
            {active ? active.instrument : 'Standby'}
          </p>
          <p className="truncate text-xs text-zinc-400">
            {noteDescription ?? 'Esperando reproducción'}
          </p>
        </div>
      </div>

      <div
        aria-label="Últimas notas reproducidas"
        className="flex flex-wrap items-center gap-1.5"
      >
        {history.length === 0 ? (
          <span className="font-mono text-xs text-zinc-400">
            {isPlaying ? 'Esperando notas...' : 'Sin notas recientes'}
          </span>
        ) : (
          history.map((item, idx) => {
            const isLatest = idx === history.length - 1;
            const formattedHistoryNote = formatMusicalNote(item.note);
            const historyDescription = describeMusicalNote(item.note);

            return (
              <span
                key={`${item.note}-${item.instrument}-${item.time}-${idx}`}
                title={`${formattedHistoryNote} (${historyDescription}) · ${item.instrument}`}
                className={[
                  'rounded border px-2 py-0.5 font-mono text-xs transition-colors',
                  isLatest
                    ? 'border-cyan-400/45 bg-cyan-400/10 text-cyan-200'
                    : 'border-zinc-800 bg-zinc-950/90 text-zinc-300',
                ].join(' ')}
              >
                {formattedHistoryNote}
              </span>
            );
          })
        )}
      </div>
    </div>
  );
}

function ActiveLiveNoteMonitor() {
  const [monitor, setMonitor] = useState<{
    active: ActiveNoteEvent | null;
    history: ActiveNoteEvent[];
  }>({ active: null, history: [] });

  useEffect(() => {
    return audioEngine.setOnNoteListener((event) => {
      setMonitor((prev) => ({
        active: event,
        history: [...prev.history, event].slice(-4),
      }));
    });
  }, []);

  return (
    <LiveNoteMonitorView
      active={monitor.active}
      history={monitor.history}
      isPlaying
    />
  );
}

export function ConsoleAndVisualizerPanel({
  logs = [],
  onClearLogs,
}: ConsoleAndVisualizerPanelProps) {
  const isPlaying = useAppStore((state) => state.isPlaying);

  const canvasContainerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const consoleScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = canvasContainerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = container.clientWidth;
    let height = container.clientHeight;
    let rafId: number | null = null;

    const syncCanvasDimensions = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    syncCanvasDimensions();

    const resizeObserver = new ResizeObserver(() => {
      syncCanvasDimensions();
      if (!isPlaying) {
        drawIdleBaseline(ctx, width, height);
      }
    });
    resizeObserver.observe(container);

    if (!isPlaying) {
      drawIdleBaseline(ctx, width, height);
      return () => {
        resizeObserver.disconnect();
      };
    }

    const renderFrame = () => {
      const analyserData = audioEngine.getAnalyserData();
      drawFrequencyFrame(ctx, width, height, analyserData);
      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      resizeObserver.disconnect();
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [isPlaying]);

  useEffect(() => {
    if (consoleScrollRef.current) {
      consoleScrollRef.current.scrollTop = consoleScrollRef.current.scrollHeight;
    }
  }, [logs]);

  return (
    <div className="flex flex-col gap-4 lg:h-[540px]">
      {/* Visualizador en tiempo real con HTML5 Canvas */}
      <section
        aria-label="Visualizador de audio"
        className="daw-panel flex flex-col overflow-hidden"
      >
        <header className="flex items-center justify-between border-b border-zinc-800/90 bg-zinc-900/60 px-4 py-2.5">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-cyan-400" />
            <h2 className="text-sm font-semibold tracking-wide text-zinc-100 uppercase">
              Visualizador FFT
            </h2>
          </div>
          <span
            className={[
              'rounded border px-2.5 py-0.5 font-mono text-xs',
              isPlaying
                ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                : 'border-zinc-700 bg-zinc-950 text-zinc-300',
            ].join(' ')}
          >
            {isPlaying ? 'Live · Tone.Analyser' : 'Standby · Canvas'}
          </span>
        </header>

        <div
          ref={canvasContainerRef}
          className="relative h-28 w-full overflow-hidden bg-zinc-950"
        >
          {/* Cuadrícula sutil de osciloscopio */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                'linear-gradient(to right, #27272a 1px, transparent 1px), linear-gradient(to bottom, #27272a 1px, transparent 1px)',
              backgroundSize: '20px 20px',
            }}
          />

          <canvas
            ref={canvasRef}
            aria-label="Espectro de frecuencias en tiempo real"
            className="relative z-10 block h-full w-full"
          />
        </div>

        {/* Monitor compacto de nota / sonido activo */}
        {isPlaying ? (
          <ActiveLiveNoteMonitor />
        ) : (
          <LiveNoteMonitorView active={null} history={[]} isPlaying={false} />
        )}
      </section>

      {/* Consola de salida en tiempo real */}
      <section
        aria-label="Consola de salida"
        className="daw-panel flex min-h-[210px] flex-1 flex-col overflow-hidden"
      >
        <header className="flex items-center justify-between border-b border-zinc-800/90 bg-zinc-900/60 px-4 py-2.5">
          <div className="flex items-center gap-2">
            <Terminal className="h-4 w-4 text-violet-400" />
            <h2 className="text-sm font-semibold tracking-wide text-zinc-100 uppercase">
              Consola de salida
            </h2>
          </div>

          <button
            type="button"
            onClick={onClearLogs}
            disabled={logs.length === 0 || !onClearLogs}
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-950/90 px-2.5 py-1 text-xs font-medium text-zinc-300 transition-colors hover:border-zinc-600 hover:text-zinc-100 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Limpiar</span>
          </button>
        </header>

        <div
          ref={consoleScrollRef}
          role="log"
          aria-live="polite"
          className="flex-1 overflow-y-auto bg-zinc-950/95 p-3.5 font-mono text-sm leading-relaxed"
        >
          {logs.length === 0 ? (
            <p className="text-sm text-zinc-400">
              Consola limpia. Usa Play, Stop o ajusta el BPM para ver eventos.
            </p>
          ) : (
            <ul className="space-y-1.5">
              {logs.map((entry) => (
                <li key={entry.id} className="flex items-start gap-2.5">
                  <span className="shrink-0 text-zinc-400">
                    [{entry.timestamp}]
                  </span>
                  <span className={TONE_CLASS_MAP[entry.tone]}>
                    {entry.message}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
