import * as Tone from 'tone';

export type SynthWaveform = 'sine' | 'triangle' | 'sawtooth' | 'square';

export interface AudioParseResult {
  hasKick: boolean;
  hasSnare: boolean;
  hasHihat: boolean;
  hihatSubdivision: '8n' | '16n';
  notes: string[];
  waveform: SynthWaveform;
  usedFallback: boolean;
  summary: string;
}

const DEFAULT_FALLBACK_NOTES = ['C4', 'E4', 'G4', 'A4'];
const MAX_PARSED_NOTES = 16;

const NOTE_REGEX = /\b([a-gA-G](?:#|b)?[1-7])\b/g;

/**
 * Elimina comentarios de línea/bloque y valida balance básico de comillas,
 * paréntesis y corchetes sin ejecutar código (sin eval).
 */
function sanitizeAndValidateCode(source: string): string {
  let clean = '';
  let inSingleQuote = false;
  let inDoubleQuote = false;
  let inBacktick = false;
  let inLineComment = false;
  let inBlockComment = false;
  let parenDepth = 0;
  let bracketDepth = 0;

  for (let i = 0; i < source.length; i += 1) {
    const ch = source[i];
    const next = source[i + 1];

    if (inLineComment) {
      if (ch === '\n') {
        inLineComment = false;
        clean += '\n';
      }
      continue;
    }

    if (inBlockComment) {
      if (ch === '*' && next === '/') {
        inBlockComment = false;
        i += 1;
        clean += ' ';
      }
      continue;
    }

    if (inSingleQuote || inDoubleQuote || inBacktick) {
      clean += ch;
      if (ch === '\\') {
        if (next !== undefined) {
          clean += next;
          i += 1;
        }
        continue;
      }
      if (inSingleQuote && ch === "'") inSingleQuote = false;
      else if (inDoubleQuote && ch === '"') inDoubleQuote = false;
      else if (inBacktick && ch === '`') inBacktick = false;
      continue;
    }

    if (ch === '/' && next === '/') {
      inLineComment = true;
      i += 1;
      continue;
    }

    if (ch === '/' && next === '*') {
      inBlockComment = true;
      i += 1;
      continue;
    }

    if (ch === "'") inSingleQuote = true;
    else if (ch === '"') inDoubleQuote = true;
    else if (ch === '`') inBacktick = true;
    else if (ch === '(') parenDepth += 1;
    else if (ch === ')') {
      parenDepth -= 1;
      if (parenDepth < 0) {
        throw new Error('Error de sintaxis: paréntesis de cierre ")" inesperado.');
      }
    } else if (ch === '[') bracketDepth += 1;
    else if (ch === ']') {
      bracketDepth -= 1;
      if (bracketDepth < 0) {
        throw new Error('Error de sintaxis: corchete de cierre "]" inesperado.');
      }
    }

    clean += ch;
  }

  if (inSingleQuote || inDoubleQuote || inBacktick) {
    throw new Error('Error de sintaxis: comillas sin cerrar en el código.');
  }
  if (parenDepth > 0) {
    throw new Error('Error de sintaxis: faltan paréntesis de cierre ")".');
  }
  if (bracketDepth > 0) {
    throw new Error('Error de sintaxis: faltan corchetes de cierre "]".');
  }

  return clean;
}

function normalizeNote(rawNote: string): string {
  return rawNote[0].toUpperCase() + rawNote.slice(1);
}

function detectWaveform(cleanCode: string): SynthWaveform {
  if (/\bsawtooth\b/i.test(cleanCode)) return 'sawtooth';
  if (/\bsquare\b/i.test(cleanCode)) return 'square';
  if (/\bsine\b/i.test(cleanCode)) return 'sine';
  return 'triangle';
}

export function parseCodeToPattern(code: string): AudioParseResult {
  const cleanCode = sanitizeAndValidateCode(code);

  let hasKick = /\b(kick|bd)\b/i.test(cleanCode);
  let hasSnare = /\b(snare|sd|cp|clap)\b/i.test(cleanCode);
  let hasHihat = /\b(hihat|hi-hat|hh|hat)\b/i.test(cleanCode);
  const hihatSubdivision: '8n' | '16n' = /hh\*16/i.test(cleanCode) ? '16n' : '8n';
  const waveform = detectWaveform(cleanCode);

  const notes: string[] = [];
  for (const match of cleanCode.matchAll(NOTE_REGEX)) {
    if (notes.length >= MAX_PARSED_NOTES) break;
    notes.push(normalizeNote(match[1]));
  }

  const hasSynthKeyword = /\b(synth|play|note|sawtooth|square|triangle|sine)\b/i.test(
    cleanCode,
  );

  let usedFallback = false;

  if (!hasKick && !hasSnare && !hasHihat && notes.length === 0) {
    if (hasSynthKeyword) {
      notes.push(...DEFAULT_FALLBACK_NOTES);
      hasKick = true;
      hasHihat = true;
    } else {
      usedFallback = true;
      hasKick = true;
      hasSnare = true;
      hasHihat = true;
    }
  }

  const activeParts: string[] = [];
  if (hasKick) activeParts.push('Kick');
  if (hasSnare) activeParts.push('Snare');
  if (hasHihat) activeParts.push('Hi-Hat');
  if (notes.length > 0) activeParts.push(`Synth (${notes.length} notas)`);

  const summary = usedFallback
    ? 'Beat base amigable'
    : activeParts.join(' · ');

  return {
    hasKick,
    hasSnare,
    hasHihat,
    hihatSubdivision,
    notes,
    waveform,
    usedFallback,
    summary,
  };
}

class AudioEngineService {
  private masterGain: Tone.Gain | null = null;
  private analyser: Tone.Analyser | null = null;
  private kickSynth: Tone.MembraneSynth | null = null;
  private snareSynth: Tone.NoiseSynth | null = null;
  private hihatFilter: Tone.Filter | null = null;
  private hihatSynth: Tone.NoiseSynth | null = null;
  private synthFilter: Tone.Filter | null = null;
  private melodySynth: Tone.PolySynth<Tone.Synth> | null = null;
  private activeSequences: Tone.Sequence[] = [];
  private isRunning = false;

  private ensureAudioGraph(): void {
    if (this.masterGain && this.analyser) {
      return;
    }

    this.masterGain = new Tone.Gain(0.8);
    this.analyser = new Tone.Analyser('fft', 64);
    this.masterGain.connect(this.analyser);
    this.analyser.connect(Tone.getDestination());

    this.kickSynth = new Tone.MembraneSynth({
      pitchDecay: 0.04,
      octaves: 5,
      oscillator: { type: 'sine' },
      envelope: {
        attack: 0.001,
        decay: 0.24,
        sustain: 0.01,
        release: 0.28,
      },
    }).connect(this.masterGain);
    this.kickSynth.volume.value = -4;

    this.snareSynth = new Tone.NoiseSynth({
      noise: { type: 'white' },
      envelope: {
        attack: 0.001,
        decay: 0.14,
        sustain: 0,
      },
    }).connect(this.masterGain);
    this.snareSynth.volume.value = -11;

    this.hihatFilter = new Tone.Filter(7500, 'highpass').connect(this.masterGain);
    this.hihatSynth = new Tone.NoiseSynth({
      noise: { type: 'white' },
      envelope: {
        attack: 0.001,
        decay: 0.04,
        sustain: 0,
      },
    }).connect(this.hihatFilter);
    this.hihatSynth.volume.value = -16;

    this.synthFilter = new Tone.Filter(1900, 'lowpass').connect(this.masterGain);
    this.melodySynth = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'triangle' },
      envelope: {
        attack: 0.01,
        decay: 0.22,
        sustain: 0.25,
        release: 0.35,
      },
    }).connect(this.synthFilter);
    this.melodySynth.volume.value = -10;
  }

  private clearSequences(): void {
    for (const seq of this.activeSequences) {
      seq.stop();
      seq.dispose();
    }
    this.activeSequences = [];
  }

  async start(code: string, bpm: number): Promise<AudioParseResult> {
    const parsed = parseCodeToPattern(code);

    await Tone.start();
    this.ensureAudioGraph();
    this.stop();

    const transport = Tone.getTransport();
    transport.bpm.value = bpm;

    if (parsed.hasKick && this.kickSynth) {
      const kick = this.kickSynth;
      const kickSeq = new Tone.Sequence(
        (time, hit) => {
          if (hit) {
            kick.triggerAttackRelease('C1', '8n', time);
          }
        },
        [1, 0, 1, 0, 1, 0, 1, 0],
        '8n',
      ).start(0);
      this.activeSequences.push(kickSeq);
    }

    if (parsed.hasSnare && this.snareSynth) {
      const snare = this.snareSynth;
      const snareSeq = new Tone.Sequence(
        (time, hit) => {
          if (hit) {
            snare.triggerAttackRelease('16n', time);
          }
        },
        [0, 0, 1, 0, 0, 0, 1, 0],
        '8n',
      ).start(0);
      this.activeSequences.push(snareSeq);
    }

    if (parsed.hasHihat && this.hihatSynth) {
      const hihat = this.hihatSynth;
      const pattern =
        parsed.hihatSubdivision === '16n'
          ? [1, 1, 1, 1, 1, 1, 1, 1]
          : [1, 1, 1, 1];
      const hihatSeq = new Tone.Sequence(
        (time, hit) => {
          if (hit) {
            hihat.triggerAttackRelease('32n', time);
          }
        },
        pattern,
        parsed.hihatSubdivision,
      ).start(0);
      this.activeSequences.push(hihatSeq);
    }

    if (parsed.notes.length > 0 && this.melodySynth) {
      const melody = this.melodySynth;
      melody.set({ oscillator: { type: parsed.waveform } });
      const melodySeq = new Tone.Sequence(
        (time, note) => {
          if (note) {
            melody.triggerAttackRelease(note, '8n', time);
          }
        },
        parsed.notes,
        '8n',
      ).start(0);
      this.activeSequences.push(melodySeq);
    }

    transport.start('+0.05');
    this.isRunning = true;

    return parsed;
  }

  stop(): void {
    const transport = Tone.getTransport();
    transport.stop();
    transport.position = 0;
    this.clearSequences();
    this.melodySynth?.releaseAll();
    this.isRunning = false;
  }

  updateBpm(bpm: number): void {
    const transport = Tone.getTransport();
    if (this.isRunning) {
      transport.bpm.rampTo(bpm, 0.05);
    } else {
      transport.bpm.value = bpm;
    }
  }

  getAnalyserData(): Float32Array | null {
    if (!this.analyser || !this.isRunning) {
      return null;
    }
    const value = this.analyser.getValue();
    if (Array.isArray(value)) {
      return value[0] ?? null;
    }
    return value;
  }
}

export const audioEngine = new AudioEngineService();
