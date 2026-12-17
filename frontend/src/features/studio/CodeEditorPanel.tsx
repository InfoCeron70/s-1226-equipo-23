import { useEffect, useMemo, useRef, useState } from 'react';
import { javascript } from '@codemirror/lang-javascript';
import CodeMirror, { keymap, Prec } from '@uiw/react-codemirror';
import { Check, Copy, FileCode2, RotateCcw } from 'lucide-react';
import { DEFAULT_CODE, useAppStore } from '../../store/useAppStore';
import { codeVibeEditorTheme } from './editorTheme';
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
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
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

  const isDefaultCode = code === DEFAULT_CODE;

  return (
    <section
      aria-label="Editor de código"
      className="daw-panel flex h-[380px] flex-col overflow-hidden lg:h-[540px]"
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
    </section>
  );
}
