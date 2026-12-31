import { useEffect, useMemo, useRef, useState } from 'react';
import { javascript } from '@codemirror/lang-javascript';
import CodeMirror, { keymap, Prec } from '@uiw/react-codemirror';
import { Check, Copy, FileCode2, Music2, RotateCcw } from 'lucide-react';
import { DEFAULT_CODE, useAppStore } from '../../store/useAppStore';
import { codeVibeEditorTheme } from './editorTheme';
import {
  INSTRUMENT_CHIPS,
  insertSnippetIntoCode,
  type InstrumentChip,
} from './instrumentCatalog';
import { startStudioPlayback, type StudioLogger } from './playback';

export interface CodeEditorPanelProps {
  onLog?: StudioLogger;
}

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

export function CodeEditorPanel({ onLog }: CodeEditorPanelProps) {
  const code = useAppStore((state) => state.code);
  const setCode = useAppStore((state) => state.setCode);

  const [copied, setCopied] = useState(false);
  const [insertedChipId, setInsertedChipId] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const chipTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      if (chipTimerRef.current !== null) {
        window.clearTimeout(chipTimerRef.current);
      }
    };
  }, []);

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

  const handleReset = () => {
    setCode(DEFAULT_CODE);
  };

  const handleInsertChip = async (chip: InstrumentChip) => {
    const nextCode = insertSnippetIntoCode(code, chip.snippet);
    setCode(nextCode);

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
      className="daw-panel flex h-[430px] flex-col overflow-hidden sm:h-[420px] lg:h-[540px]"
    >
      {/* Encabezado del editor */}
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800/90 bg-zinc-900/60 px-4 py-2.5">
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

        <div className="flex items-center gap-2">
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
      <div className="min-h-0 flex-1 overflow-hidden bg-zinc-950">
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

      {/* Mini-guía rápida de timbres e instrumentos */}
      <div
        aria-label="Mini-guía de instrumentos"
        className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800/90 bg-zinc-900/55 px-3.5 py-2"
      >
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 inline-flex items-center gap-1 text-xs font-medium text-zinc-300">
            <Music2 className="h-3.5 w-3.5 text-cyan-400" />
            Timbres:
          </span>

          {INSTRUMENT_CHIPS.map((chip) => {
            const isInserted = insertedChipId === chip.id;
            const categoryClasses =
              chip.category === 'melody'
                ? 'border-cyan-400/25 hover:border-cyan-400/60 hover:bg-cyan-400/10 hover:text-cyan-200'
                : 'border-violet-500/30 hover:border-violet-400/60 hover:bg-violet-500/15 hover:text-violet-200';

            return (
              <button
                key={chip.id}
                type="button"
                title={`${chip.hint} — ${chip.snippet}`}
                onClick={() => void handleInsertChip(chip)}
                className={[
                  'rounded-md border px-2 py-0.5 font-mono text-xs transition-colors cursor-pointer',
                  isInserted
                    ? 'border-emerald-400/65 bg-emerald-500/15 text-emerald-200'
                    : `bg-zinc-950/90 text-zinc-200 ${categoryClasses}`,
                ].join(' ')}
              >
                {chip.label}
              </button>
            );
          })}
        </div>

        {insertedChipId && (
          <span
            role="status"
            className="inline-flex items-center gap-1 text-xs font-medium text-emerald-300"
          >
            <Check className="h-3.5 w-3.5" />
            Insertado
          </span>
        )}
      </div>
    </section>
  );
}
