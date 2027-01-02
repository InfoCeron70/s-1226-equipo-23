import { useEffect, useId, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import {
  AudioWaveform,
  Check,
  Circle,
  Disc3,
  Info,
  Lock,
  Minus,
  Pause,
  Play,
  Plus,
  Save,
  Sparkles,
  Square,
  X,
} from 'lucide-react';
import { codevibeApi } from '../../services';
import {
  audioEngine,
  type AudioEngineMode,
  type SamplesStatusReport,
} from '../../services/audioEngine';
import { MAX_BPM, MIN_BPM, useAppStore } from '../../store/useAppStore';
import { canSaveOrLike } from '../../utils/permissions';
import {
  startStudioPlayback,
  stopStudioPlayback,
  type StudioLogger,
} from './playback';

function resolveAudioExtension(mimeType: string): string {
  const normalized = mimeType.toLowerCase();
  if (normalized.includes('ogg')) return 'ogg';
  if (normalized.includes('wav')) return 'wav';
  if (normalized.includes('mp4')) return 'mp4';
  if (normalized.includes('mpeg')) return 'mp3';
  return 'webm';
}

function buildRecordingFilename(mimeType: string): string {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, '0');
  const datePart = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`;
  const timePart = `${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  return `codevibe-beat-${datePart}-${timePart}.${resolveAudioExtension(mimeType)}`;
}

function downloadRecordedBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}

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
  const currentUser = useAppStore((state) => state.currentUser);
  const openAuthModal = useAppStore((state) => state.openAuthModal);

  const [bpmDraft, setBpmDraft] = useState(String(bpm));
  const [isEditingBpm, setIsEditingBpm] = useState(false);
  const [isStartingAudio, setIsStartingAudio] = useState(false);
  const [isRecording, setIsRecording] = useState(() =>
    audioEngine.getIsRecording(),
  );
  const [isRecordingBusy, setIsRecordingBusy] = useState(false);
  const [isSaveFormOpen, setIsSaveFormOpen] = useState(false);
  const [projectTitle, setProjectTitle] = useState('');
  const [isSavingProject, setIsSavingProject] = useState(false);
  const [audioMode, setAudioMode] = useState<AudioEngineMode>(() =>
    audioEngine.getAudioMode(),
  );
  const [samplesStatus, setSamplesStatus] = useState<SamplesStatusReport>(() =>
    audioEngine.getSamplesStatus(),
  );
  const [isModeTooltipOpen, setIsModeTooltipOpen] = useState(false);
  const [isFallbackNoticeDismissed, setIsFallbackNoticeDismissed] =
    useState(false);

  const bpmLogTimerRef = useRef<number | null>(null);
  const lastLoggedBpmRef = useRef(bpm);
  const modeTooltipId = useId();

  const canSave = canSaveOrLike(currentUser);

  useEffect(() => {
    const unsubscribe = audioEngine.subscribeSamplesStatus((nextStatus) => {
      setSamplesStatus(nextStatus);
    });
    return () => {
      unsubscribe();
      if (bpmLogTimerRef.current !== null) {
        window.clearTimeout(bpmLogTimerRef.current);
      }
      if (audioEngine.getIsRecording()) {
        void audioEngine.stopRecording();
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

  const handleToggleRecording = async () => {
    if (isRecordingBusy) return;
    setIsRecordingBusy(true);

    try {
      if (!isRecording) {
        await audioEngine.startRecording();
        const active = audioEngine.getIsRecording();
        setIsRecording(active);

        if (active) {
          onLog?.(
            '● Grabando audio del Estudio. Pulsa "Detener y descargar" para exportar.',
            'info',
          );
        } else {
          onLog?.(
            '✖ No se pudo iniciar la grabación de audio en este navegador.',
            'error',
          );
        }
        return;
      }

      const blob = await audioEngine.stopRecording();
      setIsRecording(false);

      if (!blob || blob.size === 0) {
        onLog?.(
          '✖ La grabación finalizó sin datos de audio disponibles.',
          'error',
        );
        return;
      }

      const filename = buildRecordingFilename(blob.type);
      downloadRecordedBlob(blob, filename);
      onLog?.(`⬇ Audio descargado: ${filename}`, 'play');
    } finally {
      setIsRecordingBusy(false);
    }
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

  const handleGuestSaveClick = () => {
    onLog?.(
      'ℹ Modo Invitado: inicia sesión como Creador o Admin para guardar tu proyecto.',
      'info',
    );
    openAuthModal('login');
  };

  const handleSaveProject = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedTitle = projectTitle.trim();
    if (!trimmedTitle || isSavingProject) return;

    setIsSavingProject(true);
    try {
      const { code: latestCode, bpm: latestBpm } = useAppStore.getState();
      const created = await codevibeApi.createProject({
        title: trimmedTitle,
        code: latestCode,
        bpm: latestBpm,
        authorId: currentUser.id,
        authorName: currentUser.name,
      });
      onLog?.(
        `✓ Proyecto "${created.title}" guardado en Comunidad (${created.bpm} BPM).`,
        'play',
      );
      setProjectTitle('');
      setIsSaveFormOpen(false);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'No se pudo guardar el proyecto.';
      onLog?.(`✖ ${message}`, 'error');
    } finally {
      setIsSavingProject(false);
    }
  };

  const handleAudioModeChange = (nextMode: AudioEngineMode) => {
    if (nextMode === audioMode) return;
    audioEngine.setAudioMode(nextMode);
    setAudioMode(nextMode);
    setSamplesStatus(audioEngine.getSamplesStatus());
    setIsFallbackNoticeDismissed(false);

    if (nextMode === 'samples') {
      onLog?.(
        '♪ Modo Real MP3 activado: cargando muestras en /samples/ (fallback sintetizado automático si faltan archivos).',
        'info',
      );
    } else {
      onLog?.('♪ Modo Synth activado: síntesis pura en Tone.js.', 'info');
    }
  };

  const fallbackLabels = samplesStatus.fallbackInstruments.map(
    (key) => samplesStatus.instruments[key].label,
  );
  const loadedLabels = samplesStatus.loadedInstruments.map(
    (key) => samplesStatus.instruments[key].label,
  );

  return (
    <div className="space-y-2.5">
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

          <button
            type="button"
            onClick={() => void handleToggleRecording()}
            disabled={isRecordingBusy}
            aria-pressed={isRecording}
            title={
              isRecording
                ? 'Detener grabación y descargar el audio'
                : 'Grabar audio del Estudio y exportarlo'
            }
            className={[
              'inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-sm font-medium transition-all cursor-pointer disabled:cursor-wait disabled:opacity-65',
              isRecording
                ? 'border-rose-500/65 bg-rose-500/15 text-rose-200 shadow-[0_0_16px_rgb(244_63_94_/_0.25)] hover:bg-rose-500/25'
                : 'border-zinc-700 bg-zinc-900/90 text-zinc-200 hover:border-rose-500/50 hover:bg-rose-500/10 hover:text-rose-200',
            ].join(' ')}
          >
            {isRecording ? (
              <>
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 animate-pulse rounded-full bg-rose-500 shadow-[0_0_8px_#f43f5e]"
                />
                <span>
                  {isRecordingBusy ? 'Exportando...' : 'Detener y descargar'}
                </span>
              </>
            ) : (
              <>
                <Circle className="h-3.5 w-3.5 fill-rose-500 text-rose-500" />
                <span>Grabar</span>
              </>
            )}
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

          {/* Selector híbrido Synth | Real MP3 */}
          <div
            className="relative"
            onMouseEnter={() => setIsModeTooltipOpen(true)}
            onMouseLeave={() => setIsModeTooltipOpen(false)}
          >
            <div
              role="group"
              aria-label="Modo del motor de audio"
              aria-describedby={isModeTooltipOpen ? modeTooltipId : undefined}
              className="inline-flex items-center rounded-lg border border-zinc-800 bg-zinc-950/90 p-0.5"
            >
              <button
                type="button"
                aria-pressed={audioMode === 'synth'}
                onFocus={() => setIsModeTooltipOpen(true)}
                onBlur={() => setIsModeTooltipOpen(false)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setIsModeTooltipOpen(false);
                }}
                onClick={() => handleAudioModeChange('synth')}
                className={[
                  'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer',
                  audioMode === 'synth'
                    ? 'bg-cyan-400/20 text-cyan-200 shadow-[0_0_12px_rgb(34_211_238_/_0.18)]'
                    : 'text-zinc-400 hover:text-zinc-200',
                ].join(' ')}
              >
                <AudioWaveform className="h-3.5 w-3.5" />
                <span>Synth</span>
              </button>

              <button
                type="button"
                aria-pressed={audioMode === 'samples'}
                onFocus={() => setIsModeTooltipOpen(true)}
                onBlur={() => setIsModeTooltipOpen(false)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setIsModeTooltipOpen(false);
                }}
                onClick={() => handleAudioModeChange('samples')}
                className={[
                  'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer',
                  audioMode === 'samples'
                    ? 'bg-emerald-500/20 text-emerald-200 shadow-[0_0_12px_rgb(16_185_129_/_0.18)]'
                    : 'text-zinc-400 hover:text-zinc-200',
                ].join(' ')}
              >
                <Disc3 className="h-3.5 w-3.5" />
                <span>Real MP3</span>
              </button>
            </div>

            {isModeTooltipOpen && (
              <div
                id={modeTooltipId}
                role="tooltip"
                className="pointer-events-none absolute top-full left-0 z-30 mt-2 w-72 rounded-xl border border-zinc-700/90 bg-zinc-950/95 p-3 text-xs leading-relaxed text-zinc-200 shadow-[0_14px_34px_rgb(0_0_0_/_0.7)] backdrop-blur-md"
              >
                <p className="font-semibold text-zinc-100">
                  Motor híbrido Synth | Real MP3
                </p>
                <p className="mt-1 text-zinc-300">
                  <strong className="text-cyan-300">Synth:</strong> síntesis pura
                  Tone.js sin descargas.
                </p>
                <p className="mt-0.5 text-zinc-300">
                  <strong className="text-emerald-300">Real MP3:</strong> usa
                  muestras de{' '}
                  <code className="font-mono text-zinc-100">/samples/</code> para
                  batería, piano y guitarras, con fallback automático si falta
                  algún archivo.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Estado, Guardar proyecto y Asistente IA */}
        <div className="flex flex-wrap items-center gap-2.5">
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

          {canSave ? (
            <button
              type="button"
              onClick={() => setIsSaveFormOpen((prev) => !prev)}
              aria-expanded={isSaveFormOpen}
              className={[
                'inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-sm font-medium transition-all cursor-pointer',
                isSaveFormOpen
                  ? 'border-cyan-400 bg-cyan-400/20 text-cyan-200'
                  : 'border-cyan-400/40 bg-cyan-400/10 text-cyan-300 hover:border-cyan-400/70 hover:bg-cyan-400/20',
              ].join(' ')}
            >
              <Save className="h-4 w-4" />
              <span>Guardar</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleGuestSaveClick}
              title="Inicia sesión como Creador o Admin para guardar proyectos"
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/35 bg-amber-500/10 px-3.5 py-2 text-sm font-medium text-amber-200 transition-colors hover:border-amber-400/60 hover:bg-amber-500/15 cursor-pointer"
            >
              <Lock className="h-4 w-4 text-amber-300" />
              <span>Inicia sesión para guardar</span>
            </button>
          )}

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

      {/* Aviso sutil cuando Real MP3 usa fallback sintetizado o está cargando */}
      {audioMode === 'samples' &&
        !isFallbackNoticeDismissed &&
        (samplesStatus.anyLoading ||
          fallbackLabels.length > 0 ||
          samplesStatus.allReady) && (
          <div
            role="status"
            className={[
              'daw-panel flex items-center justify-between gap-3 px-3.5 py-2 text-xs',
              samplesStatus.allReady
                ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200'
                : samplesStatus.anyLoading
                  ? 'border-cyan-400/35 bg-cyan-400/10 text-cyan-200'
                  : 'border-amber-500/35 bg-amber-500/10 text-amber-200',
            ].join(' ')}
          >
            <div className="flex items-start gap-2 sm:items-center">
              <Info className="mt-0.5 h-4 w-4 shrink-0 sm:mt-0" />
              <span>
                {samplesStatus.anyLoading ? (
                  <>
                    <strong>Modo Real MP3:</strong> verificando archivos{' '}
                    <code className="font-mono">.mp3</code> en{' '}
                    <code className="font-mono">/samples/</code> (sintetizador
                    activo mientras carga).
                  </>
                ) : fallbackLabels.length > 0 ? (
                  <>
                    <strong>Modo Real MP3:</strong> faltan archivos{' '}
                    <code className="font-mono">.mp3</code> en{' '}
                    <code className="font-mono">/samples/</code>; usando
                    fallback sintetizado para{' '}
                    <strong>{fallbackLabels.join(', ')}</strong>.
                    {loadedLabels.length > 0 && (
                      <>
                        {' '}
                        Muestras cargadas:{' '}
                        <strong>{loadedLabels.join(', ')}</strong>.
                      </>
                    )}
                  </>
                ) : (
                  <>
                    <strong>Modo Real MP3 activo:</strong> muestras{' '}
                    <code className="font-mono">.mp3</code> cargadas para{' '}
                    <strong>{loadedLabels.join(', ')}</strong>.
                  </>
                )}
              </span>
            </div>

            {!samplesStatus.anyLoading && (
              <button
                type="button"
                onClick={() => setIsFallbackNoticeDismissed(true)}
                aria-label="Ocultar aviso de muestras"
                className="rounded p-1 opacity-80 transition-opacity hover:opacity-100 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}

      {/* Barra compacta para guardar proyecto (solo usuarios autenticados) */}
      {canSave && isSaveFormOpen && (
        <form
          onSubmit={(event) => void handleSaveProject(event)}
          className="daw-panel flex flex-wrap items-center justify-between gap-3 border-cyan-400/35 bg-zinc-900/90 px-4 py-3"
        >
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <label
              htmlFor="studio-save-title"
              className="shrink-0 text-sm font-medium text-zinc-200"
            >
              Título del proyecto:
            </label>
            <input
              id="studio-save-title"
              type="text"
              value={projectTitle}
              onChange={(e) => setProjectTitle(e.target.value)}
              placeholder="Ej: Acid Sunset 124"
              className="min-w-44 flex-1 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-sm text-zinc-100 placeholder:text-zinc-400 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={!projectTitle.trim() || isSavingProject}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/45 bg-emerald-500/15 px-3.5 py-1.5 text-sm font-semibold text-emerald-300 transition-colors hover:bg-emerald-500/25 disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
            >
              <Check className="h-4 w-4" />
              <span>{isSavingProject ? 'Guardando...' : 'Publicar'}</span>
            </button>
            <button
              type="button"
              onClick={() => setIsSaveFormOpen(false)}
              aria-label="Cancelar guardado"
              className="rounded-lg border border-zinc-700 bg-zinc-950 p-1.5 text-zinc-300 hover:text-zinc-100 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
