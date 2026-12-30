import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowDownToLine,
  Bot,
  Check,
  ClipboardCheck,
  Loader2,
  Send,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
import {
  codevibeApi,
  evaluateCodeLocally,
  isUsingMocks,
  suggestCodeLocally,
} from '../../services';
import type { AssistantEvaluateResponse } from '../../services';
import { audioEngine } from '../../services/audioEngine';
import { MAX_BPM, MIN_BPM, useAppStore } from '../../store/useAppStore';
import {
  ASSISTANT_PRESETS,
  explainCurrentCode,
  type AssistantPreset,
} from './assistantPresets';
import type { StudioLogger } from './playback';

export interface AssistantDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onLog?: StudioLogger;
  onApplyCode?: (code: string, bpm?: number) => void;
}

interface SuggestedSnippet {
  code: string;
  bpm?: number;
  title?: string;
}

interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  source?: 'api' | 'mock' | 'fallback';
  suggestion?: SuggestedSnippet;
  evaluation?: AssistantEvaluateResponse;
}

type LoadingAction = 'suggest' | 'evaluate' | null;

function createMessageId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function getScoreBadgeClasses(score: number): string {
  if (score >= 75) {
    return 'border-emerald-500/45 bg-emerald-500/15 text-emerald-300';
  }
  if (score >= 50) {
    return 'border-cyan-400/45 bg-cyan-400/15 text-cyan-300';
  }
  return 'border-amber-500/45 bg-amber-500/15 text-amber-300';
}

export function AssistantDrawer({
  isOpen,
  onClose,
  onLog,
  onApplyCode,
}: AssistantDrawerProps) {
  const setCode = useAppStore((state) => state.setCode);
  const setBpm = useAppStore((state) => state.setBpm);
  const isPlaying = useAppStore((state) => state.isPlaying);

  const [query, setQuery] = useState('');
  const [insertedId, setInsertedId] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [assistantError, setAssistantError] = useState<string | null>(null);
  const [loadingAction, setLoadingAction] = useState<LoadingAction>(null);
  const [messages, setMessages] = useState<AssistantMessage[]>(() => [
    {
      id: 'welcome',
      role: 'assistant',
      text: isUsingMocks()
        ? 'Soy tu Tutor IA en modo local. Prueba un preset, evalúa tu código actual o escribe una consulta para recibir sugerencias.'
        : 'Soy tu Tutor IA conectado al backend. Pide sugerencias sobre tu código actual o evalúa tu composición en tiempo real.',
    },
  ]);

  const feedbackTimerRef = useRef<number | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const isLoading = loadingAction !== null;
  const mocksEnabled = isUsingMocks();

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current !== null) {
        window.clearTimeout(feedbackTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages.length, loadingAction, isOpen]);

  const showApplyFeedback = (label: string, nextBpm?: number, id?: string) => {
    setInsertedId(id ?? null);
    setStatusBanner(
      nextBpm !== undefined
        ? `Aplicado "${label}" (${nextBpm} BPM). Pulsa Play o Ctrl+Enter.`
        : `Código "${label}" aplicado al editor. Pulsa Play o Ctrl+Enter.`,
    );
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = window.setTimeout(() => {
      setInsertedId(null);
      setStatusBanner(null);
    }, 3000);
  };

  const applyCodeToEditor = (
    nextCode: string,
    nextBpm?: number,
    label = 'Sugerencia IA',
    presetId?: string,
  ) => {
    const validBpm =
      typeof nextBpm === 'number' && Number.isFinite(nextBpm)
        ? Math.min(MAX_BPM, Math.max(MIN_BPM, Math.round(nextBpm)))
        : undefined;

    if (onApplyCode) {
      onApplyCode(nextCode, validBpm);
    } else {
      setCode(nextCode);
      if (validBpm !== undefined) {
        setBpm(validBpm);
      }
    }

    if (validBpm !== undefined && isPlaying) {
      audioEngine.updateBpm(validBpm);
    }

    onLog?.(
      validBpm !== undefined
        ? `✦ Asistente IA aplicó "${label}" (${validBpm} BPM) en el editor.`
        : `✦ Asistente IA aplicó "${label}" en el editor.`,
      'info',
    );
    showApplyFeedback(label, validBpm, presetId);
  };

  const handleInsertPreset = (preset: AssistantPreset) => {
    applyCodeToEditor(preset.code, preset.bpm, preset.title, preset.id);
  };

  const handleExplainCurrentCode = () => {
    const { code, bpm } = useAppStore.getState();
    const explanation = explainCurrentCode(code, bpm);

    setMessages((prev) => [
      ...prev,
      {
        id: createMessageId(),
        role: 'user',
        text: 'Explica el código actual del editor.',
      },
      {
        id: createMessageId(),
        role: 'assistant',
        text: explanation,
        source: 'mock',
      },
    ]);
  };

  const handleEvaluateCode = async () => {
    if (isLoading) return;

    const { code, bpm } = useAppStore.getState();
    setAssistantError(null);
    setLoadingAction('evaluate');

    setMessages((prev) => [
      ...prev,
      {
        id: createMessageId(),
        role: 'user',
        text: 'Evalúa el código actual del editor.',
      },
    ]);

    try {
      const evaluation = await codevibeApi.evaluateCode({ code, bpm });
      setMessages((prev) => [
        ...prev,
        {
          id: createMessageId(),
          role: 'assistant',
          text: evaluation.summary,
          source: evaluation.source ?? (mocksEnabled ? 'mock' : 'api'),
          evaluation,
        },
      ]);
      onLog?.(
        `✦ Evaluación IA completada: ${evaluation.score}/100.`,
        'info',
      );
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Error al conectar con el servicio de evaluación.';
      setAssistantError(
        `No se pudo evaluar con el servidor (${message}). Se muestra una evaluación local de respaldo.`,
      );

      const fallback = evaluateCodeLocally(code, bpm);
      setMessages((prev) => [
        ...prev,
        {
          id: createMessageId(),
          role: 'assistant',
          text: fallback.summary,
          source: 'fallback',
          evaluation: { ...fallback, source: 'mock' },
        },
      ]);
    } finally {
      setLoadingAction(null);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed || isLoading) return;

    const { code, bpm } = useAppStore.getState();
    setQuery('');
    setAssistantError(null);
    setLoadingAction('suggest');

    setMessages((prev) => [
      ...prev,
      {
        id: createMessageId(),
        role: 'user',
        text: trimmed,
      },
    ]);

    try {
      const reply = await codevibeApi.suggestCode({
        code,
        prompt: trimmed,
        bpm,
      });

      setMessages((prev) => [
        ...prev,
        {
          id: createMessageId(),
          role: 'assistant',
          text: reply.explanation,
          source: reply.source ?? (mocksEnabled ? 'mock' : 'api'),
          suggestion: reply.suggestedCode
            ? {
                code: reply.suggestedCode,
                bpm: reply.recommendedBpm,
                title: reply.presetTitle ?? 'Sugerencia IA',
              }
            : undefined,
        },
      ]);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Error al consultar el asistente.';
      setAssistantError(
        `No se pudo obtener respuesta del servidor (${message}). Se muestra una sugerencia local de respaldo.`,
      );

      const fallback = suggestCodeLocally(trimmed, code, bpm);
      setMessages((prev) => [
        ...prev,
        {
          id: createMessageId(),
          role: 'assistant',
          text: fallback.explanation,
          source: 'fallback',
          suggestion: fallback.suggestedCode
            ? {
                code: fallback.suggestedCode,
                bpm: fallback.recommendedBpm,
                title: fallback.presetTitle ?? 'Sugerencia local',
              }
            : undefined,
        },
      ]);
    } finally {
      setLoadingAction(null);
    }
  };

  return (
    <>
      {isOpen && (
        <button
          type="button"
          aria-label="Cerrar panel del Asistente IA"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs"
        />
      )}

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Asistente IA de CodeVibe"
        aria-hidden={!isOpen}
        className={[
          'fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-violet-500/35 bg-zinc-950/95 shadow-2xl shadow-black/80 backdrop-blur-md transition-transform duration-200',
          isOpen
            ? 'visible translate-x-0'
            : 'invisible pointer-events-none translate-x-full',
        ].join(' ')}
      >
        {/* Cabecera */}
        <header className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900/70 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-violet-500/45 bg-violet-500/15 text-violet-300 shadow-[0_0_16px_rgb(168_85_247_/_0.2)]">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-zinc-100">
                Asistente IA
              </h2>
              <p className="text-sm text-zinc-300">
                {mocksEnabled
                  ? 'Tutor generativo · Modo mock'
                  : 'Tutor generativo · API conectada'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar Asistente IA"
            className="rounded-lg border border-zinc-700 bg-zinc-900 p-2 text-zinc-300 transition-colors hover:border-zinc-600 hover:text-zinc-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        {/* Contenido scrollable */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {statusBanner && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2.5 text-sm font-medium text-emerald-300"
            >
              <Check className="h-4 w-4 shrink-0" />
              <span>{statusBanner}</span>
            </div>
          )}

          {assistantError && (
            <div
              role="alert"
              className="flex items-start justify-between gap-2 rounded-xl border border-amber-500/45 bg-amber-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-amber-200"
            >
              <span className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                <span>{assistantError}</span>
              </span>
              <button
                type="button"
                onClick={() => setAssistantError(null)}
                aria-label="Cerrar aviso de error"
                className="rounded p-0.5 text-amber-300 hover:bg-amber-500/20 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Acciones rápidas sobre el código actual */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold tracking-wide text-zinc-200 uppercase">
                Análisis del editor
              </h3>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={handleExplainCurrentCode}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/40 bg-cyan-400/10 px-3 py-1.5 text-xs font-semibold text-cyan-300 transition-colors hover:border-cyan-400/70 hover:bg-cyan-400/20 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                >
                  <Wand2 className="h-3.5 w-3.5" />
                  <span>Explicar</span>
                </button>
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => void handleEvaluateCode()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/45 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 transition-colors hover:border-emerald-400/70 hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                >
                  {loadingAction === 'evaluate' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <ClipboardCheck className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {loadingAction === 'evaluate'
                      ? 'Evaluando...'
                      : 'Evaluar código'}
                  </span>
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {ASSISTANT_PRESETS.map((preset) => {
                const isJustInserted = insertedId === preset.id;

                return (
                  <article
                    key={preset.id}
                    className="daw-panel space-y-3 border-zinc-800 bg-zinc-900/75 p-4 transition-colors hover:border-violet-500/40"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-1">
                        <h4 className="text-sm font-semibold text-zinc-100">
                          {preset.title}
                        </h4>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded border border-cyan-400/35 bg-cyan-400/10 px-2 py-0.5 font-mono text-xs font-semibold text-cyan-300">
                            {preset.bpm} BPM
                          </span>
                          <span className="rounded border border-violet-500/35 bg-violet-500/10 px-2 py-0.5 text-xs font-medium text-violet-200">
                            {preset.tag}
                          </span>
                        </div>
                      </div>
                    </div>

                    <p className="text-sm leading-relaxed text-zinc-300">
                      {preset.description}
                    </p>

                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => handleInsertPreset(preset)}
                        className={[
                          'inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all sm:text-sm cursor-pointer',
                          isJustInserted
                            ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                            : 'border-violet-500/45 bg-violet-500/15 text-violet-200 hover:border-violet-400/75 hover:bg-violet-500/25',
                        ].join(' ')}
                      >
                        {isJustInserted ? (
                          <>
                            <Check className="h-4 w-4" />
                            <span>Insertado</span>
                          </>
                        ) : (
                          <>
                            <ArrowDownToLine className="h-4 w-4" />
                            <span>Insertar en el Editor</span>
                          </>
                        )}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>

          {/* Conversación educativa y resultados */}
          <div className="space-y-3 border-t border-zinc-800 pt-4">
            <h3 className="text-sm font-semibold tracking-wide text-zinc-200 uppercase">
              Consultas y evaluación
            </h3>

            <div className="space-y-3">
              {messages.map((msg) => {
                const suggestion = msg.suggestion;
                const evaluation = msg.evaluation;

                return (
                  <div
                    key={msg.id}
                    className={[
                      'rounded-xl border p-3.5 text-sm leading-relaxed',
                      msg.role === 'user'
                        ? 'ml-6 border-cyan-400/30 bg-cyan-400/10 text-zinc-100'
                        : 'mr-2 border-zinc-800 bg-zinc-900/90 text-zinc-200',
                    ].join(' ')}
                  >
                    <div className="mb-1.5 flex items-center justify-between gap-2 text-xs font-semibold">
                      <span className="inline-flex items-center gap-1.5">
                        {msg.role === 'assistant' ? (
                          <>
                            <Bot className="h-3.5 w-3.5 text-violet-400" />
                            <span className="text-violet-300">Tutor IA</span>
                          </>
                        ) : (
                          <span className="text-cyan-300">Tú</span>
                        )}
                      </span>

                      {msg.role === 'assistant' && msg.source && (
                        <span className="rounded border border-zinc-700 bg-zinc-950 px-1.5 py-0.5 font-mono text-xs font-medium text-zinc-300 uppercase">
                          {msg.source === 'api'
                            ? 'API'
                            : msg.source === 'fallback'
                              ? 'Respaldo'
                              : 'Mock'}
                        </span>
                      )}
                    </div>

                    {evaluation && (
                      <div className="mb-2.5 flex items-center justify-between gap-2 rounded-lg border border-zinc-800 bg-zinc-950/90 px-3 py-2">
                        <span className="text-xs font-semibold text-zinc-300 uppercase">
                          Puntaje del código
                        </span>
                        <span
                          className={[
                            'rounded-full border px-2.5 py-0.5 font-mono text-xs font-bold',
                            getScoreBadgeClasses(evaluation.score),
                          ].join(' ')}
                        >
                          {evaluation.score}/100
                        </span>
                      </div>
                    )}

                    <p>{msg.text}</p>

                    {evaluation && evaluation.strengths.length > 0 && (
                      <div className="mt-3 space-y-1">
                        <p className="text-xs font-semibold text-emerald-300 uppercase">
                          Puntos fuertes
                        </p>
                        <ul className="list-disc space-y-1 pl-4 text-xs text-zinc-300">
                          {evaluation.strengths.map((item, idx) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {evaluation && evaluation.suggestions.length > 0 && (
                      <div className="mt-3 space-y-1">
                        <p className="text-xs font-semibold text-cyan-300 uppercase">
                          Sugerencias de mejora
                        </p>
                        <ul className="list-disc space-y-1 pl-4 text-xs text-zinc-300">
                          {evaluation.suggestions.map((item, idx) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {suggestion && (
                      <div className="mt-3 space-y-2 rounded-lg border border-zinc-800 bg-zinc-950/90 p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-zinc-200">
                            {suggestion.title ?? 'Sugerencia generada'}
                            {typeof suggestion.bpm === 'number'
                              ? ` (${suggestion.bpm} BPM)`
                              : ''}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              applyCodeToEditor(
                                suggestion.code,
                                suggestion.bpm,
                                suggestion.title,
                              )
                            }
                            className="inline-flex items-center gap-1 rounded-md border border-violet-500/45 bg-violet-500/15 px-2.5 py-1 text-xs font-semibold text-violet-200 transition-colors hover:bg-violet-500/25 cursor-pointer"
                          >
                            <ArrowDownToLine className="h-3.5 w-3.5" />
                            <span>Aplicar al Editor</span>
                          </button>
                        </div>

                        <pre className="max-h-32 overflow-auto rounded border border-zinc-800/80 bg-zinc-950 p-2 font-mono text-xs leading-relaxed text-emerald-300">
                          <code>{suggestion.code}</code>
                        </pre>
                      </div>
                    )}
                  </div>
                );
              })}

              {isLoading && (
                <div
                  role="status"
                  className="mr-2 flex items-center gap-2.5 rounded-xl border border-violet-500/35 bg-violet-500/10 px-3.5 py-3 text-sm text-violet-200"
                >
                  <Loader2 className="h-4 w-4 animate-spin text-violet-300" />
                  <span>
                    {loadingAction === 'evaluate'
                      ? 'Evaluando el código actual...'
                      : 'Generando sugerencia con el asistente...'}
                  </span>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          </div>
        </div>

        {/* Consulta personalizada */}
        <form
          onSubmit={(event) => void handleSubmit(event)}
          className="border-t border-zinc-800 bg-zinc-900/60 p-4"
        >
          <label htmlFor="assistant-query-input" className="sr-only">
            Escribe una consulta sobre música generativa
          </label>
          <div className="flex items-center gap-2">
            <input
              id="assistant-query-input"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              disabled={isLoading}
              placeholder="Ej: sugiere un bajo techno o mejora este ritmo..."
              className="min-w-0 flex-1 rounded-lg border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-400 focus:border-violet-400 focus:outline-none disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={!query.trim() || isLoading}
              aria-label="Enviar consulta al Asistente IA"
              className="inline-flex shrink-0 items-center justify-center rounded-lg border border-violet-500/50 bg-violet-500/20 p-2.5 text-violet-200 transition-colors hover:border-violet-400 hover:bg-violet-500/30 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
            >
              {loadingAction === 'suggest' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </button>
          </div>
        </form>
      </aside>
    </>
  );
}
