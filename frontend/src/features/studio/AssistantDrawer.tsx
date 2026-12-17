import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import {
  ArrowDownToLine,
  Bot,
  Check,
  Send,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
import { audioEngine } from '../../services/audioEngine';
import { useAppStore } from '../../store/useAppStore';
import {
  ASSISTANT_PRESETS,
  explainCurrentCode,
  generateAssistantReply,
  type AssistantPreset,
} from './assistantPresets';
import type { StudioLogger } from './playback';

export interface AssistantDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onLog?: StudioLogger;
}

interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  preset?: AssistantPreset;
}

function createMessageId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function AssistantDrawer({
  isOpen,
  onClose,
  onLog,
}: AssistantDrawerProps) {
  const setCode = useAppStore((state) => state.setCode);
  const setBpm = useAppStore((state) => state.setBpm);
  const isPlaying = useAppStore((state) => state.isPlaying);

  const [query, setQuery] = useState('');
  const [insertedId, setInsertedId] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [messages, setMessages] = useState<AssistantMessage[]>(() => [
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Soy tu Tutor IA local. Elige una acción rápida para probar patrones en el editor o pregúntame sobre ritmos, timbres y BPM.',
    },
  ]);

  const feedbackTimerRef = useRef<number | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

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
  }, [messages.length, isOpen]);

  const showInsertFeedback = (preset: AssistantPreset) => {
    setInsertedId(preset.id);
    setStatusBanner(
      `Insertado "${preset.title}" (${preset.bpm} BPM). Pulsa Play o Ctrl+Enter.`,
    );
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = window.setTimeout(() => {
      setInsertedId(null);
      setStatusBanner(null);
    }, 3000);
  };

  const handleInsertPreset = (preset: AssistantPreset) => {
    setCode(preset.code);
    setBpm(preset.bpm);
    if (isPlaying) {
      audioEngine.updateBpm(preset.bpm);
    }
    onLog?.(
      `✦ Asistente IA insertó "${preset.title}" (${preset.bpm} BPM) en el editor.`,
      'info',
    );
    showInsertFeedback(preset);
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
      },
    ]);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;

    const { code, bpm } = useAppStore.getState();
    const reply = generateAssistantReply(trimmed, code, bpm);

    setMessages((prev) => [
      ...prev,
      {
        id: createMessageId(),
        role: 'user',
        text: trimmed,
      },
      {
        id: createMessageId(),
        role: 'assistant',
        text: reply.explanation,
        preset: reply.recommendedPreset,
      },
    ]);
    setQuery('');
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
                Tutor generativo · Modo local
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

          {/* Acciones rápidas */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold tracking-wide text-zinc-200 uppercase">
                Acciones rápidas
              </h3>
              <button
                type="button"
                onClick={handleExplainCurrentCode}
                className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/40 bg-cyan-400/10 px-3 py-1.5 text-xs font-semibold text-cyan-300 transition-colors hover:border-cyan-400/70 hover:bg-cyan-400/20 cursor-pointer"
              >
                <Wand2 className="h-3.5 w-3.5" />
                <span>Explicar código actual</span>
              </button>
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

          {/* Conversación educativa */}
          <div className="space-y-3 border-t border-zinc-800 pt-4">
            <h3 className="text-sm font-semibold tracking-wide text-zinc-200 uppercase">
              Consultas y tutoría
            </h3>

            <div className="space-y-3">
              {messages.map((msg) => {
                const recommendedPreset = msg.preset;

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
                    <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold">
                      {msg.role === 'assistant' ? (
                        <>
                          <Bot className="h-3.5 w-3.5 text-violet-400" />
                          <span className="text-violet-300">Tutor IA</span>
                        </>
                      ) : (
                        <span className="text-cyan-300">Tú</span>
                      )}
                    </div>

                    <p>{msg.text}</p>

                    {recommendedPreset && (
                      <div className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-zinc-800 bg-zinc-950/90 px-3 py-2">
                        <span className="text-xs font-semibold text-zinc-200">
                          {recommendedPreset.title} ({recommendedPreset.bpm} BPM)
                        </span>
                        <button
                          type="button"
                          onClick={() => handleInsertPreset(recommendedPreset)}
                          className="inline-flex items-center gap-1 rounded-md border border-violet-500/45 bg-violet-500/15 px-2.5 py-1 text-xs font-semibold text-violet-200 transition-colors hover:bg-violet-500/25 cursor-pointer"
                        >
                          <ArrowDownToLine className="h-3.5 w-3.5" />
                          <span>Insertar en el Editor</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>
          </div>
        </div>

        {/* Consulta personalizada */}
        <form
          onSubmit={handleSubmit}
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
              placeholder="Ej: quiero un arpegio synthwave o bajo minimal..."
              className="min-w-0 flex-1 rounded-lg border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-400 focus:border-violet-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!query.trim()}
              aria-label="Enviar consulta al Asistente IA"
              className="inline-flex shrink-0 items-center justify-center rounded-lg border border-violet-500/50 bg-violet-500/20 p-2.5 text-violet-200 transition-colors hover:border-violet-400 hover:bg-violet-500/30 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        </form>
      </aside>
    </>
  );
}
