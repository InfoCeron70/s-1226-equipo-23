import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { javascript } from '@codemirror/lang-javascript';
import CodeMirror, { keymap, Prec } from '@uiw/react-codemirror';
import {
  Check,
  Copy,
  Cpu,
  FileCode2,
  Music2,
  RotateCcw,
  Share2,
  X,
} from 'lucide-react';
import { DEFAULT_CODE, useAppStore } from '../../store/useAppStore';
import { codeVibeEditorTheme } from './editorTheme';
import {
  INSTRUMENT_CHIPS,
  insertSnippetIntoCode,
  type InstrumentCategory,
  type InstrumentChip,
} from './instrumentCatalog';
import { startStudioPlayback, type StudioLogger } from './playback';
import { buildShareUrl, decodeCodeFromUrlParam } from './shareUrl';

export interface CodeEditorPanelProps {
  onLog?: StudioLogger;
}

interface TooltipState {
  chip: InstrumentChip;
  left: number;
  width: number;
}

const CATEGORY_BADGE_CLASSES: Record<InstrumentCategory, string> = {
  'Cuerda pulsada': 'border-cyan-400/35 bg-cyan-400/10 text-cyan-200',
  'Teclado / Armonía':
    'border-emerald-400/35 bg-emerald-500/10 text-emerald-200',
  'Synth-Pop': 'border-violet-400/35 bg-violet-500/15 text-violet-200',
  Percusión: 'border-amber-400/35 bg-amber-500/10 text-amber-200',
  'Voz / Coros': 'border-rose-400/35 bg-rose-500/10 text-rose-200',
};

const KIND_CHIP_CLASSES: Record<InstrumentChip['kind'], string> = {
  melody:
    'border-cyan-400/25 hover:border-cyan-400/60 hover:bg-cyan-400/10 hover:text-cyan-200 focus-visible:border-cyan-400/70',
  percussion:
    'border-violet-500/30 hover:border-violet-400/60 hover:bg-violet-500/15 hover:text-violet-200 focus-visible:border-violet-400/70',
  vocal:
    'border-rose-400/30 hover:border-rose-400/60 hover:bg-rose-500/15 hover:text-rose-200 focus-visible:border-rose-400/70',
};

const BASIC_SETUP_OPTIONS = {
  lineNumbers: true,
  highlightActiveLineGutter: true,
  highlightActiveLine: true,
  bracketMatching: true,
  closeBrackets: true,
  autocompletion: false,
  foldGutter: false,
  dropCursor: true,
  indentOnInput: true,
};

function ChipTooltip({
  id,
  tooltip,
}: {
  id: string;
  tooltip: TooltipState;
}) {
  const { chip, left, width } = tooltip;

  return (
    <div
      id={id}
      role="tooltip"
      style={{ left: `${left}px`, width: `${width}px` }}
      className="pointer-events-none absolute bottom-full z-20 mb-2 rounded-xl border border-zinc-700/90 bg-zinc-950/95 p-3.5 shadow-[0_14px_34px_rgb(0_0_0_/_0.7)] backdrop-blur-md"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-zinc-100">
            {chip.title}
          </span>
          <code className="rounded border border-zinc-700 bg-zinc-900 px-1.5 py-0.5 font-mono text-xs text-cyan-300">
            {chip.label}
          </code>
        </div>
        <span
          className={`rounded-full border px-2 py-0.5 text-xs font-medium ${CATEGORY_BADGE_CLASSES[chip.category]}`}
        >
          {chip.category}
        </span>
      </div>

      <div className="mt-2 flex items-center gap-1.5 font-mono text-xs text-cyan-300">
        <Cpu className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
        <span>{chip.engine}</span>
      </div>

      <p className="mt-1.5 text-xs leading-relaxed text-zinc-200">
        {chip.description}
      </p>

      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {chip.props.map((prop) => (
          <code
            key={prop}
            className="rounded border border-zinc-700/80 bg-zinc-900 px-1.5 py-0.5 font-mono text-xs text-zinc-200"
          >
            {prop}
          </code>
        ))}
      </div>
    </div>
  );
}

function ChipInfoCard({
  chip,
  isJustInserted,
  onClose,
}: {
  chip: InstrumentChip;
  isJustInserted: boolean;
  onClose: () => void;
}) {
  return (
    <div
      aria-label={`Ficha informativa de ${chip.title}`}
      className="mt-2.5 rounded-lg border border-zinc-800 bg-zinc-950/90 px-3 py-2.5"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-zinc-100 sm:text-sm">
            {chip.title}
          </span>
          <span
            className={`rounded-full border px-2 py-0.5 text-xs font-medium ${CATEGORY_BADGE_CLASSES[chip.category]}`}
          >
            {chip.category}
          </span>
          <code className="rounded border border-zinc-800 bg-zinc-900 px-1.5 py-0.5 font-mono text-xs text-cyan-300">
            {chip.engine}
          </code>
          {isJustInserted && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-300">
              <Check className="h-3.5 w-3.5" />
              Insertado
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar ficha del timbre"
          className="rounded p-1 text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-100 cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <p className="mt-1 text-xs leading-relaxed text-zinc-300">
        {chip.description}
      </p>

      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        {chip.props.map((prop) => (
          <code
            key={prop}
            className="rounded border border-zinc-800 bg-zinc-900/90 px-1.5 py-0.5 font-mono text-xs text-zinc-200"
          >
            {prop}
          </code>
        ))}
      </div>
    </div>
  );
}

export function CodeEditorPanel({ onLog }: CodeEditorPanelProps) {
  const code = useAppStore((state) => state.code);
  const setCode = useAppStore((state) => state.setCode);

  const [copied, setCopied] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [insertedChipId, setInsertedChipId] = useState<string | null>(null);
  const [selectedChip, setSelectedChip] = useState<InstrumentChip | null>(null);
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const shareTimerRef = useRef<number | null>(null);
  const chipTimerRef = useRef<number | null>(null);
  const handledShareParamRef = useRef<string | null>(null);
  const timbresBarRef = useRef<HTMLDivElement | null>(null);
  const tooltipId = useId();

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      if (shareTimerRef.current !== null) {
        window.clearTimeout(shareTimerRef.current);
      }
      if (chipTimerRef.current !== null) {
        window.clearTimeout(chipTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const codeParam = new URLSearchParams(window.location.search).get('code');
    if (!codeParam || handledShareParamRef.current === codeParam) {
      return;
    }
    handledShareParamRef.current = codeParam;

    const decoded = decodeCodeFromUrlParam(codeParam);
    if (decoded && decoded.trim().length > 0) {
      setCode(decoded);
      onLog?.('✦ Beat cargado desde enlace compartido.', 'info');
    }
  }, [setCode, onLog]);

  const extensions = useMemo(
    () => [
      javascript({ jsx: false, typescript: false }),
      Prec.highest(
        keymap.of([
          {
            key: 'Mod-Enter',
            run: () => {
              void startStudioPlayback(onLog);
              return true;
            },
          },
        ]),
      ),
    ],
    [onLog],
  );

  const lineCount = useMemo(() => Math.max(1, code.split('\n').length), [code]);

  const handleCopy = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(code);
      }
      setCopied(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleShare = async () => {
    const shareUrl = buildShareUrl(code);
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error('Clipboard API no disponible.');
      }
      await navigator.clipboard.writeText(shareUrl);
      setShareCopied(true);
      if (shareTimerRef.current !== null) {
        window.clearTimeout(shareTimerRef.current);
      }
      shareTimerRef.current = window.setTimeout(() => {
        setShareCopied(false);
      }, 2200);
      onLog?.('✦ Enlace para compartir copiado al portapapeles.', 'info');
    } catch {
      setShareCopied(false);
      onLog?.(
        '✖ No se pudo copiar el enlace compartido al portapapeles.',
        'error',
      );
    }
  };

  const handleReset = () => {
    setCode(DEFAULT_CODE);
  };

  const openTooltip = (chip: InstrumentChip, target: HTMLButtonElement) => {
    const bar = timbresBarRef.current;
    if (!bar) {
      setTooltip({ chip, left: 8, width: 320 });
      return;
    }

    const barRect = bar.getBoundingClientRect();
    const chipRect = target.getBoundingClientRect();
    const tooltipWidth = Math.min(340, Math.max(220, barRect.width - 16));
    const chipCenter = chipRect.left - barRect.left + chipRect.width / 2;
    const clampedLeft = Math.max(
      8,
      Math.min(chipCenter - tooltipWidth / 2, barRect.width - tooltipWidth - 8),
    );

    setTooltip({ chip, left: clampedLeft, width: tooltipWidth });
  };

  const closeTooltipFor = (chipId: string) => {
    setTooltip((prev) => (prev?.chip.id === chipId ? null : prev));
  };

  const handleInsertChip = async (chip: InstrumentChip) => {
    const nextCode = insertSnippetIntoCode(code, chip.snippet);
    setCode(nextCode);
    setSelectedChip(chip);

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(chip.snippet);
      }
    } catch {
      // Ignorar si el navegador bloquea el portapapeles
    }

    setInsertedChipId(chip.id);
    if (chipTimerRef.current !== null) {
      window.clearTimeout(chipTimerRef.current);
    }
    chipTimerRef.current = window.setTimeout(() => {
      setInsertedChipId(null);
    }, 1800);

    onLog?.(`✦ Insertado "${chip.label}": ${chip.snippet}`, 'info');
  };

  const isDefaultCode = code === DEFAULT_CODE;

  return (
    <section
      aria-label="Editor de código"
      className="daw-panel flex min-h-[460px] flex-col sm:min-h-[440px] lg:min-h-[540px]"
    >
      {/* Encabezado del editor */}
      <header className="flex flex-wrap items-center justify-between gap-2 rounded-t-xl border-b border-zinc-800/90 bg-zinc-900/60 px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <FileCode2 className="h-4 w-4 text-cyan-400" />
          <span className="font-mono text-sm font-semibold text-zinc-100">
            beat.cv.js
          </span>
          <span className="rounded border border-zinc-700 bg-zinc-950 px-2 py-0.5 font-mono text-xs text-zinc-300">
            {lineCount} líneas
          </span>
          <span className="hidden rounded border border-cyan-400/25 bg-cyan-400/10 px-2 py-0.5 font-mono text-xs text-cyan-300 sm:inline-block">
            Ctrl+Enter · Play
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-950/90 px-2.5 py-1 text-xs font-medium text-zinc-200 transition-colors hover:border-cyan-400/50 hover:text-cyan-300 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                <span className="text-emerald-300">Copiado</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Copiar</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => void handleShare()}
            title="Generar enlace compartible del beat actual (?code=...)"
            className={[
              'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer',
              shareCopied
                ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300'
                : 'border-zinc-700 bg-zinc-950/90 text-zinc-200 hover:border-emerald-400/50 hover:text-emerald-300',
            ].join(' ')}
          >
            {shareCopied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                <span>¡Link copiado!</span>
              </>
            ) : (
              <>
                <Share2 className="h-3.5 w-3.5" />
                <span>Compartir</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleReset}
            disabled={isDefaultCode}
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-950/90 px-2.5 py-1 text-xs font-medium text-zinc-200 transition-colors hover:border-violet-400/50 hover:text-violet-200 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Restaurar ejemplo</span>
          </button>
        </div>
      </header>

      {/* Editor CodeMirror 6 */}
      <div className="min-h-[260px] flex-1 overflow-hidden bg-zinc-950 lg:min-h-[360px]">
        <CodeMirror
          value={code}
          height="100%"
          className="h-full"
          theme={codeVibeEditorTheme}
          extensions={extensions}
          basicSetup={BASIC_SETUP_OPTIONS}
          placeholder="// Escribe tu patrón rítmico o melodía..."
          onChange={(value) => setCode(value)}
        />
      </div>

      {/* Mini-guía educativa de timbres e instrumentos */}
      <div
        aria-label="Mini-guía de instrumentos"
        className="rounded-b-xl border-t border-zinc-800/90 bg-zinc-900/55 px-3.5 py-2.5"
      >
        <div
          ref={timbresBarRef}
          className="relative flex flex-wrap items-center justify-between gap-2"
        >
          {tooltip && <ChipTooltip id={tooltipId} tooltip={tooltip} />}

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 inline-flex items-center gap-1 text-xs font-medium text-zinc-300">
              <Music2 className="h-3.5 w-3.5 text-cyan-400" />
              Timbres:
            </span>

            {INSTRUMENT_CHIPS.map((chip) => {
              const isInserted = insertedChipId === chip.id;
              const isSelected = selectedChip?.id === chip.id;
              const isTooltipTarget = tooltip?.chip.id === chip.id;
              const kindClasses = KIND_CHIP_CLASSES[chip.kind];

              return (
                <button
                  key={chip.id}
                  type="button"
                  aria-describedby={isTooltipTarget ? tooltipId : undefined}
                  onMouseEnter={(event) => openTooltip(chip, event.currentTarget)}
                  onMouseLeave={() => closeTooltipFor(chip.id)}
                  onFocus={(event) => openTooltip(chip, event.currentTarget)}
                  onBlur={() => closeTooltipFor(chip.id)}
                  onKeyDown={(event) => {
                    if (event.key === 'Escape') {
                      setTooltip(null);
                    }
                  }}
                  onClick={() => void handleInsertChip(chip)}
                  className={[
                    'rounded-md border px-2 py-0.5 font-mono text-xs transition-colors outline-none cursor-pointer',
                    isInserted
                      ? 'border-emerald-400/65 bg-emerald-500/15 text-emerald-200'
                      : isSelected
                        ? 'border-cyan-400/60 bg-cyan-400/10 text-cyan-100'
                        : `bg-zinc-950/90 text-zinc-200 ${kindClasses}`,
                  ].join(' ')}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>
        </div>

        {selectedChip && (
          <ChipInfoCard
            chip={selectedChip}
            isJustInserted={insertedChipId === selectedChip.id}
            onClose={() => setSelectedChip(null)}
          />
        )}
      </div>
    </section>
  );
}
