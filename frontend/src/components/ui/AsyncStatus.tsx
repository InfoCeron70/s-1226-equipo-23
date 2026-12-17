import { AlertTriangle, Loader2, RotateCcw } from 'lucide-react';

export interface LoadingStateProps {
  message?: string;
}

export function LoadingState({
  message = 'Cargando datos...',
}: LoadingStateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="daw-panel flex flex-col items-center justify-center gap-3 px-6 py-12 text-center"
    >
      <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-cyan-400/35 bg-cyan-400/10 text-cyan-400 shadow-[0_0_16px_rgb(34_211_238_/_0.15)]">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
      <p className="text-sm font-medium text-zinc-200">{message}</p>
    </div>
  );
}

export interface ErrorStateProps {
  message: string;
  onRetry: () => void;
}

export function ErrorState({ message, onRetry }: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="daw-panel flex flex-col items-center justify-center gap-4 border-rose-500/35 bg-zinc-900/90 px-6 py-10 text-center"
    >
      <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-400">
        <AlertTriangle className="h-5 w-5" />
      </div>
      <div className="max-w-md space-y-1">
        <h2 className="text-base font-semibold text-zinc-100">
          No pudimos cargar esta sección
        </h2>
        <p className="text-sm text-zinc-300">{message}</p>
      </div>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex items-center gap-2 rounded-lg border border-cyan-400/45 bg-cyan-400/10 px-4 py-2 text-sm font-semibold text-cyan-300 transition-all hover:border-cyan-400/75 hover:bg-cyan-400/20 cursor-pointer"
      >
        <RotateCcw className="h-4 w-4" />
        <span>Reintentar</span>
      </button>
    </div>
  );
}
