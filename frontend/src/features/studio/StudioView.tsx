import { useCallback, useEffect, useState } from 'react';
import { audioEngine } from '../../services/audioEngine';
import { useAppStore } from '../../store/useAppStore';
import { AssistantDrawer } from './AssistantDrawer';
import { CodeEditorPanel } from './CodeEditorPanel';
import { ConsoleAndVisualizerPanel } from './ConsoleAndVisualizerPanel';
import { TransportBar } from './TransportBar';
import type { StudioLogEntry, StudioLogTone } from './types';

function formatTimestamp(): string {
  return new Date().toLocaleTimeString('es-ES', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function createLogEntry(message: string, tone: StudioLogTone): StudioLogEntry {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: formatTimestamp(),
    message,
    tone,
  };
}

export function StudioView() {
  const [isAssistantOpen, setIsAssistantOpen] = useState(false);
  const [logs, setLogs] = useState<StudioLogEntry[]>(() => [
    createLogEntry(
      '● Estudio listo · Presiona Play para iniciar el motor Tone.js.',
      'info',
    ),
  ]);

  const appendLog = useCallback((message: string, tone: StudioLogTone = 'info') => {
    setLogs((prev) => [...prev, createLogEntry(message, tone)]);
  }, []);

  const clearLogs = useCallback(() => {
    setLogs([]);
  }, []);

  useEffect(() => {
    return () => {
      audioEngine.stop();
      useAppStore.getState().stop();
    };
  }, []);

  return (
    <div className="space-y-4">
      <TransportBar
        onLog={appendLog}
        isAssistantOpen={isAssistantOpen}
        onToggleAssistant={() => setIsAssistantOpen((prev) => !prev)}
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <CodeEditorPanel onLog={appendLog} />
        </div>
        <div className="lg:col-span-5">
          <ConsoleAndVisualizerPanel logs={logs} onClearLogs={clearLogs} />
        </div>
      </div>

      <AssistantDrawer
        isOpen={isAssistantOpen}
        onClose={() => setIsAssistantOpen(false)}
        onLog={appendLog}
      />
    </div>
  );
}
