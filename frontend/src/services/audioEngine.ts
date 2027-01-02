import * as Tone from 'tone';

export type SynthWaveform = 'sine' | 'triangle' | 'sawtooth' | 'square';
export type GuitarInstrument = 'guitar' | 'pluck' | 'electric-guitar';
export type ExtendedInstrument = 'piano' | 'rhodes' | 'pad' | 'bell';
export type DarkwaveInstrument =
  | 'dm-bass'
  | 'dm-lead'
  | 'dm-strings'
  | 'dm-brass';
export type VocalInstrument = 'choir';
export type MelodyInstrument =
  | SynthWaveform
  | GuitarInstrument
  | ExtendedInstrument
  | DarkwaveInstrument
  | VocalInstrument;

export type AudioEngineMode = 'synth' | 'samples';
export type SampleInstrumentKey =
  | 'drums'
  | 'piano'
  | 'guitar'
  | 'electric-guitar';
export type SampleLoadState = 'idle' | 'loading' | 'loaded' | 'fallback';

export interface SampleInstrumentStatus {
  key: SampleInstrumentKey;
  label: string;
  state: SampleLoadState;
  loadedCount: number;
  totalCount: number;
  usingFallback: boolean;
}

export interface SamplesStatusReport {
  mode: AudioEngineMode;
  anyLoading: boolean;
  allReady: boolean;
  loadedInstruments: SampleInstrumentKey[];
  fallbackInstruments: SampleInstrumentKey[];
  instruments: Record<SampleInstrumentKey, SampleInstrumentStatus>;
}

export interface MelodyLayer {
  instrument: MelodyInstrument;
  waveform: SynthWaveform;
  notes: string[];
}

export interface ActiveNoteEvent {
  note: string;
  instrument: string;
  time: number;
}

export type NoteListener = ((event: ActiveNoteEvent) => void) | null;

export interface AudioParseResult {
  hasKick: boolean;
  hasSnare: boolean;
  hasAcousticSnare: boolean;
  hasClap: boolean;
  hasDmSnare: boolean;
  hasHihat: boolean;
  hasOpenHat: boolean;
  hasRim: boolean;
  hasShaker: boolean;
  hihatSubdivision: '8n' | '16n';
  notes: string[];
  speechPhrases: string[];
  waveform: SynthWaveform;
  instrument: MelodyInstrument;
  melodyLayers: MelodyLayer[];
  usedFallback: boolean;
  summary: string;
}

type DrumSampleKey = 'bd' | 'sd' | 'hh' | 'oh' | 'cp' | 'rim' | 'shaker';

const DRUM_SAMPLE_KEYS: readonly DrumSampleKey[] = [
  'bd',
  'sd',
  'hh',
  'oh',
  'cp',
  'rim',
  'shaker',
];

const DRUM_SAMPLE_URLS: Record<DrumSampleKey, string> = {
  bd: 'bd.mp3',
  sd: 'sd.mp3',
  hh: 'hh.mp3',
  oh: 'oh.mp3',
  cp: 'cp.mp3',
  rim: 'rim.mp3',
  shaker: 'shaker.mp3',
};

const PIANO_SAMPLE_URLS: Record<string, string> = {
  C3: 'C3.mp3',
  E3: 'E3.mp3',
  G3: 'G3.mp3',
  C4: 'C4.mp3',
};

const PIANO_CDN_BASE_URL = 'https://tonejs.github.io/audio/salamander/';
const PIANO_CDN_SAMPLE_URLS: Record<string, string> = {
  C3: 'C3.mp3',
  'D#3': 'Ds3.mp3',
  'F#3': 'Fs3.mp3',
  A3: 'A3.mp3',
  C4: 'C4.mp3',
  'D#4': 'Ds4.mp3',
  'F#4': 'Fs4.mp3',
  A4: 'A4.mp3',
};

const GUITAR_SAMPLE_URLS: Record<string, string> = {
  C3: 'C3.mp3',
  E3: 'E3.mp3',
  G3: 'G3.mp3',
  C4: 'C4.mp3',
};

const ELECTRIC_GUITAR_SAMPLE_URLS: Record<string, string> = {
  E2: 'E2.mp3',
  A2: 'A2.mp3',
  D3: 'D3.mp3',
  G3: 'G3.mp3',
};

const SAMPLE_INSTRUMENT_LABELS: Record<SampleInstrumentKey, string> = {
  drums: 'batería',
  piano: 'piano',
  guitar: 'guitarra acústica',
  'electric-guitar': 'guitarra eléctrica',
};

const DRUM_DISPLAY_NOTES: Record<DrumSampleKey, string> = {
  bd: 'BD',
  sd: 'SD',
  hh: 'HH',
  oh: 'OH',
  cp: 'CP',
  rim: 'RIM',
  shaker: 'SHK',
};

const DEFAULT_FALLBACK_NOTES = ['C4', 'E4', 'G4', 'A4'];
const DEFAULT_GUITAR_NOTES = ['E2', 'G2', 'A2', 'B2'];
const DEFAULT_CHOIR_NOTES = ['C3', 'E3', 'G3'];
const DEFAULT_DARKWAVE_NOTES: Partial<Record<DarkwaveInstrument, string[]>> = {
  'dm-bass': ['E2', 'E2', 'G2', 'A2'],
  'dm-lead': ['B4', 'E5', 'D5', 'B4'],
  'dm-strings': ['E3', 'G3', 'B3', 'E4'],
  'dm-brass': ['E4', 'G4', 'B4', 'D5'],
};
const MAX_PARSED_NOTES = 16;
const MAX_SPEECH_PHRASES = 4;

const NOTE_REGEX = /\b([a-gA-G](?:#|b)?[1-7])\b/g;
const NOTE_CALL_REGEX = /\bnote\s*\(\s*(['"`])([\s\S]*?)\1\s*\)/gi;
const SPEAK_CALL_REGEX =
  /\bspeak\s*\(\s*(['"`])([\s\S]*?)\1\s*\)(?:\s*\.once\s*\(\s*\))?/gi;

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

const INSTRUMENT_MATCHERS: ReadonlyArray<{
  pattern: RegExp;
  instrument: MelodyInstrument;
  label: string;
}> = [
  { pattern: /\bdm[-_\s]?bass\b/i, instrument: 'dm-bass', label: 'DM Bass' },
  { pattern: /\bdm[-_\s]?lead\b/i, instrument: 'dm-lead', label: 'DM Lead' },
  {
    pattern: /\bdm[-_\s]?strings?\b/i,
    instrument: 'dm-strings',
    label: 'DM Strings',
  },
  { pattern: /\bdm[-_\s]?brass\b/i, instrument: 'dm-brass', label: 'DM Brass' },
  {
    pattern: /\belectric[-_\s]?guitar\b/i,
    instrument: 'electric-guitar',
    label: 'Guitarra eléctrica',
  },
  { pattern: /\bguitar\b/i, instrument: 'guitar', label: 'Guitarra' },
  { pattern: /\bpluck\b/i, instrument: 'pluck', label: 'Guitarra' },
  { pattern: /\brhodes\b/i, instrument: 'rhodes', label: 'Rhodes' },
  { pattern: /\bpiano\b/i, instrument: 'piano', label: 'Piano' },
  { pattern: /\bpad\b/i, instrument: 'pad', label: 'Pad' },
  { pattern: /\bbell\b/i, instrument: 'bell', label: 'Campana' },
  { pattern: /\bchoir\b/i, instrument: 'choir', label: 'Choir' },
];

function detectInstrument(cleanCode: string): MelodyInstrument {
  for (const matcher of INSTRUMENT_MATCHERS) {
    if (matcher.pattern.test(cleanCode)) {
      return matcher.instrument;
    }
  }
  return detectWaveform(cleanCode);
}

function getInstrumentLabel(instrument: MelodyInstrument): string {
  return (
    INSTRUMENT_MATCHERS.find((item) => item.instrument === instrument)?.label ??
    'Synth'
  );
}

function resolveEffectiveWaveform(
  cleanCode: string,
  instrument: MelodyInstrument,
): SynthWaveform {
  if (
    (instrument === 'electric-guitar' ||
      instrument === 'pad' ||
      instrument === 'choir' ||
      instrument === 'dm-bass' ||
      instrument === 'dm-lead' ||
      instrument === 'dm-strings' ||
      instrument === 'dm-brass') &&
    !/\b(sine|triangle|square)\b/i.test(cleanCode)
  ) {
    return 'sawtooth';
  }
  if (
    (instrument === 'piano' ||
      instrument === 'rhodes' ||
      instrument === 'bell') &&
    !/\b(sawtooth|triangle|square)\b/i.test(cleanCode)
  ) {
    return 'sine';
  }
  return detectWaveform(cleanCode);
}

function extractNotesFromSegment(segment: string): string[] {
  const notes: string[] = [];
  for (const match of segment.matchAll(NOTE_REGEX)) {
    if (notes.length >= MAX_PARSED_NOTES) break;
    notes.push(normalizeNote(match[1]));
  }
  return notes;
}

function extractChainedSoundArg(
  source: string,
  startIndex: number,
): string | null {
  let cursor = startIndex;

  while (cursor < source.length) {
    while (cursor < source.length && /\s/.test(source[cursor])) {
      cursor += 1;
    }

    if (source[cursor] !== '.') {
      return null;
    }
    cursor += 1;

    while (cursor < source.length && /\s/.test(source[cursor])) {
      cursor += 1;
    }

    const methodMatch = /^[a-zA-Z_]\w*/.exec(source.slice(cursor));
    if (!methodMatch) {
      return null;
    }
    const methodName = methodMatch[0].toLowerCase();
    cursor += methodName.length;

    while (cursor < source.length && /\s/.test(source[cursor])) {
      cursor += 1;
    }

    if (source[cursor] !== '(') {
      return null;
    }

    let depth = 1;
    const argsStart = cursor + 1;
    cursor += 1;
    let inQuote: string | null = null;

    while (cursor < source.length && depth > 0) {
      const ch = source[cursor];
      if (inQuote) {
        if (ch === '\\') {
          cursor += 2;
          continue;
        }
        if (ch === inQuote) {
          inQuote = null;
        }
      } else if (ch === "'" || ch === '"' || ch === '`') {
        inQuote = ch;
      } else if (ch === '(') {
        depth += 1;
      } else if (ch === ')') {
        depth -= 1;
      }
      cursor += 1;
    }

    if (depth !== 0) {
      return null;
    }

    if (methodName === 'sound') {
      const argsContent = source.slice(argsStart, cursor - 1).trim();
      const literalMatch = /^(['"`])([\s\S]*)\1$/.exec(argsContent);
      return literalMatch ? literalMatch[2] : argsContent;
    }
  }

  return null;
}

function getDefaultNotesForInstrument(instrument: MelodyInstrument): string[] {
  if (
    instrument === 'dm-bass' ||
    instrument === 'dm-lead' ||
    instrument === 'dm-strings' ||
    instrument === 'dm-brass'
  ) {
    return DEFAULT_DARKWAVE_NOTES[instrument] ?? DEFAULT_FALLBACK_NOTES;
  }
  if (instrument === 'choir') {
    return DEFAULT_CHOIR_NOTES;
  }
  if (
    instrument === 'guitar' ||
    instrument === 'pluck' ||
    instrument === 'electric-guitar'
  ) {
    return DEFAULT_GUITAR_NOTES;
  }
  return DEFAULT_FALLBACK_NOTES;
}

function extractSpeechPhrases(cleanCode: string): string[] {
  const phrases: string[] = [];
  for (const match of cleanCode.matchAll(SPEAK_CALL_REGEX)) {
    const phrase = match[2].trim();
    if (!phrase) continue;
    phrases.push(phrase);
    if (phrases.length >= MAX_SPEECH_PHRASES) break;
  }
  return phrases;
}

export function parseCodeToPattern(code: string): AudioParseResult {
  const cleanCode = sanitizeAndValidateCode(code);
  const speechPhrases = extractSpeechPhrases(cleanCode);
  // Evita que palabras dentro de speak("...") disparen timbres o notas por accidente.
  const patternCode = cleanCode.replace(SPEAK_CALL_REGEX, ' ');

  let hasKick = /\b(kick|bd)\b/i.test(patternCode);
  const hasDmSnare = /\bdm[-_\s]?snare\b/i.test(patternCode);
  const codeWithoutDmSnare = patternCode.replace(/\bdm[-_\s]?snare\b/gi, ' ');
  let hasAcousticSnare = /\b(snare|sd)\b/i.test(codeWithoutDmSnare);
  const hasClap = /\b(cp|clap)\b/i.test(codeWithoutDmSnare);
  let hasSnare = hasAcousticSnare || hasClap;
  let hasHihat = /\b(hihat|hi-hat|hh|hat)\b/i.test(patternCode);
  const hasOpenHat = /\b(oh|open[-_\s]?hat)\b/i.test(patternCode);
  const hasRim = /\b(rim|rimshot)\b/i.test(patternCode);
  const hasShaker = /\bshaker\b/i.test(patternCode);
  const hihatSubdivision: '8n' | '16n' = /hh\*16/i.test(patternCode)
    ? '16n'
    : '8n';

  const melodyLayers: MelodyLayer[] = [];
  for (const match of patternCode.matchAll(NOTE_CALL_REGEX)) {
    const soundArg = extractChainedSoundArg(
      patternCode,
      (match.index ?? 0) + match[0].length,
    );
    if (!soundArg) continue;

    const layerNotes = extractNotesFromSegment(match[2]);
    if (layerNotes.length === 0) continue;

    const layerInstrument = detectInstrument(soundArg);
    const layerWaveform = resolveEffectiveWaveform(soundArg, layerInstrument);
    melodyLayers.push({
      instrument: layerInstrument,
      waveform: layerWaveform,
      notes: layerNotes,
    });
  }

  let instrument: MelodyInstrument;
  let waveform: SynthWaveform;
  let notes: string[];
  let usedFallback = false;

  const hasPercussion =
    hasKick ||
    hasSnare ||
    hasDmSnare ||
    hasHihat ||
    hasOpenHat ||
    hasRim ||
    hasShaker;

  if (melodyLayers.length > 0) {
    instrument = melodyLayers[0].instrument;
    waveform = melodyLayers[0].waveform;
    notes = melodyLayers.flatMap((layer) => layer.notes);
  } else {
    instrument = detectInstrument(patternCode);
    waveform = resolveEffectiveWaveform(patternCode, instrument);
    notes = extractNotesFromSegment(patternCode);

    const hasSynthKeyword =
      /\b(synth|play|note|sawtooth|square|triangle|sine|guitar|pluck|piano|rhodes|pad|bell|choir)\b|\b(electric[-_\s]?guitar|dm[-_\s]?(bass|lead|strings?|brass))\b/i.test(
        patternCode,
      );

    const isNamedInstrument = INSTRUMENT_MATCHERS.some(
      (item) => item.instrument === instrument,
    );

    if (isNamedInstrument && notes.length === 0) {
      notes.push(...getDefaultNotesForInstrument(instrument));
      if (!hasPercussion && speechPhrases.length === 0) {
        hasKick = true;
        hasHihat = true;
      }
    } else if (!hasPercussion && notes.length === 0 && speechPhrases.length === 0) {
      if (hasSynthKeyword) {
        notes.push(...DEFAULT_FALLBACK_NOTES);
        hasKick = true;
        hasHihat = true;
      } else {
        usedFallback = true;
        hasKick = true;
        hasSnare = true;
        hasAcousticSnare = true;
        hasHihat = true;
      }
    }

    if (notes.length > 0) {
      melodyLayers.push({
        instrument,
        waveform,
        notes: [...notes],
      });
    }
  }

  const activeParts: string[] = [];
  if (hasKick) activeParts.push('Kick');
  if (hasSnare) {
    activeParts.push(hasClap && !hasAcousticSnare ? 'Clap' : 'Snare');
  }
  if (hasDmSnare) activeParts.push('DM Snare');
  if (hasHihat) activeParts.push('Hi-Hat');
  if (hasOpenHat) activeParts.push('Open Hat');
  if (hasRim) activeParts.push('Rimshot');
  if (hasShaker) activeParts.push('Shaker');
  for (const layer of melodyLayers) {
    activeParts.push(
      `${getInstrumentLabel(layer.instrument)} (${layer.notes.length} notas)`,
    );
  }
  if (speechPhrases.length > 0) {
    activeParts.push(
      speechPhrases.length === 1
        ? `Voz ("${speechPhrases[0].slice(0, 24)}${speechPhrases[0].length > 24 ? '...' : ''}")`
        : `Voz (${speechPhrases.length} frases)`,
    );
  }

  const summary = usedFallback
    ? 'Beat base amigable'
    : activeParts.join(' · ');

  return {
    hasKick,
    hasSnare,
    hasAcousticSnare,
    hasClap,
    hasDmSnare,
    hasHihat,
    hasOpenHat,
    hasRim,
    hasShaker,
    hihatSubdivision,
    notes,
    speechPhrases,
    waveform,
    instrument,
    melodyLayers,
    usedFallback,
    summary,
  };
}

class AudioEngineService {
  private audioMode: AudioEngineMode = 'synth';
  private samplesInitialized = false;
  private drumPlayers: Tone.Players | null = null;
  private pianoSampler: Tone.Sampler | null = null;
  private guitarSampler: Tone.Sampler | null = null;
  private electricGuitarSampler: Tone.Sampler | null = null;
  private sampleStates: Record<SampleInstrumentKey, SampleInstrumentStatus> = {
    drums: {
      key: 'drums',
      label: SAMPLE_INSTRUMENT_LABELS.drums,
      state: 'idle',
      loadedCount: 0,
      totalCount: DRUM_SAMPLE_KEYS.length,
      usingFallback: false,
    },
    piano: {
      key: 'piano',
      label: SAMPLE_INSTRUMENT_LABELS.piano,
      state: 'idle',
      loadedCount: 0,
      totalCount: 4,
      usingFallback: false,
    },
    guitar: {
      key: 'guitar',
      label: SAMPLE_INSTRUMENT_LABELS.guitar,
      state: 'idle',
      loadedCount: 0,
      totalCount: 4,
      usingFallback: false,
    },
    'electric-guitar': {
      key: 'electric-guitar',
      label: SAMPLE_INSTRUMENT_LABELS['electric-guitar'],
      state: 'idle',
      loadedCount: 0,
      totalCount: 4,
      usingFallback: false,
    },
  };
  private warnedSampleKeys = new Set<SampleInstrumentKey>();
  private sampleStatusListeners = new Set<
    (status: SamplesStatusReport) => void
  >();
  private masterGain: Tone.Gain | null = null;
  private analyser: Tone.Analyser | null = null;
  private kickSynth: Tone.MembraneSynth | null = null;
  private snareSynth: Tone.NoiseSynth | null = null;
  private hihatFilter: Tone.Filter | null = null;
  private hihatSynth: Tone.NoiseSynth | null = null;
  private openHatFilter: Tone.Filter | null = null;
  private openHatSynth: Tone.NoiseSynth | null = null;
  private rimFilter: Tone.Filter | null = null;
  private rimSynth: Tone.MembraneSynth | null = null;
  private shakerFilter: Tone.Filter | null = null;
  private shakerSynth: Tone.NoiseSynth | null = null;
  private synthFilter: Tone.Filter | null = null;
  private melodySynth: Tone.PolySynth<Tone.Synth> | null = null;
  private guitarSynth: Tone.PluckSynth | null = null;
  private electricGuitarSynth: Tone.MonoSynth | null = null;
  private electricDistortion: Tone.Distortion | null = null;
  private electricCabinetFilter: Tone.Filter | null = null;
  private electricReverb: Tone.Reverb | null = null;
  private pianoFilter: Tone.Filter | null = null;
  private pianoSynth: Tone.PolySynth<Tone.FMSynth> | null = null;
  private padReverb: Tone.Reverb | null = null;
  private padFilter: Tone.Filter | null = null;
  private padSynth: Tone.PolySynth<Tone.Synth> | null = null;
  private bellSynth: Tone.PolySynth<Tone.FMSynth> | null = null;
  private dmBassSynth: Tone.MonoSynth | null = null;
  private dmLeadDelay: Tone.FeedbackDelay | null = null;
  private dmLeadChorus: Tone.Chorus | null = null;
  private dmLeadFilter: Tone.Filter | null = null;
  private dmLeadSynth: Tone.PolySynth<Tone.Synth> | null = null;
  private dmStringsReverb: Tone.Reverb | null = null;
  private dmStringsFilter: Tone.Filter | null = null;
  private dmStringsSynth: Tone.PolySynth<Tone.Synth> | null = null;
  private dmBrassSynth: Tone.PolySynth<Tone.MonoSynth> | null = null;
  private dmSnareReverb: Tone.Reverb | null = null;
  private dmSnareFilter: Tone.Filter | null = null;
  private dmSnareSynth: Tone.NoiseSynth | null = null;
  private choirFormant1: Tone.Filter | null = null;
  private choirFormant2: Tone.Filter | null = null;
  private choirFilterMix: Tone.Gain | null = null;
  private choirReverb: Tone.Reverb | null = null;
  private choirSynth: Tone.PolySynth<Tone.Synth> | null = null;
  private recorder: Tone.Recorder | null = null;
  private isRecording = false;
  private spokenOnce = new Set<string>();
  private onNoteListener: NoteListener = null;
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

    if (Tone.Recorder.supported) {
      try {
        this.recorder = new Tone.Recorder();
        this.masterGain.connect(this.recorder);
      } catch (error) {
        console.warn('[CodeVibe Audio] No se pudo inicializar Tone.Recorder:', error);
        this.recorder = null;
      }
    }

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

    this.guitarSynth = new Tone.PluckSynth({
      attackNoise: 1.2,
      dampening: 3600,
      resonance: 0.94,
      release: 0.8,
    }).connect(this.masterGain);
    this.guitarSynth.volume.value = -6;

    this.electricReverb = new Tone.Reverb({
      decay: 1.35,
      preDelay: 0.01,
    }).connect(this.masterGain);
    this.electricReverb.wet.value = 0.25;

    this.electricCabinetFilter = new Tone.Filter(3400, 'lowpass').connect(
      this.electricReverb,
    );
    this.electricDistortion = new Tone.Distortion({
      distortion: 0.42,
      oversample: '2x',
    }).connect(this.electricCabinetFilter);
    this.electricDistortion.wet.value = 0.75;

    this.electricGuitarSynth = new Tone.MonoSynth({
      oscillator: { type: 'sawtooth' },
      envelope: {
        attack: 0.006,
        decay: 0.28,
        sustain: 0.28,
        release: 0.35,
      },
      filter: {
        Q: 2,
        type: 'lowpass',
        rolloff: -12,
      },
      filterEnvelope: {
        attack: 0.01,
        decay: 0.25,
        sustain: 0.35,
        release: 0.3,
        baseFrequency: 320,
        octaves: 3.2,
      },
    }).connect(this.electricDistortion);
    this.electricGuitarSynth.volume.value = -14;

    this.openHatFilter = new Tone.Filter(6800, 'highpass').connect(
      this.masterGain,
    );
    this.openHatSynth = new Tone.NoiseSynth({
      noise: { type: 'white' },
      envelope: {
        attack: 0.002,
        decay: 0.34,
        sustain: 0.02,
        release: 0.25,
      },
    }).connect(this.openHatFilter);
    this.openHatSynth.volume.value = -14;

    this.rimFilter = new Tone.Filter(420, 'highpass').connect(this.masterGain);
    this.rimSynth = new Tone.MembraneSynth({
      pitchDecay: 0.008,
      octaves: 2.5,
      oscillator: { type: 'triangle' },
      envelope: {
        attack: 0.001,
        decay: 0.045,
        sustain: 0,
        release: 0.02,
      },
    }).connect(this.rimFilter);
    this.rimSynth.volume.value = -9;

    this.shakerFilter = new Tone.Filter({
      frequency: 5200,
      type: 'bandpass',
      Q: 1.4,
    }).connect(this.masterGain);
    this.shakerSynth = new Tone.NoiseSynth({
      noise: { type: 'pink' },
      envelope: {
        attack: 0.015,
        decay: 0.055,
        sustain: 0,
        release: 0.03,
      },
    }).connect(this.shakerFilter);
    this.shakerSynth.volume.value = -13;

    this.pianoFilter = new Tone.Filter(2800, 'lowpass').connect(
      this.masterGain,
    );
    this.pianoSynth = new Tone.PolySynth(Tone.FMSynth, {
      harmonicity: 2,
      modulationIndex: 2.4,
      oscillator: { type: 'sine' },
      modulation: { type: 'sine' },
      envelope: {
        attack: 0.008,
        decay: 0.45,
        sustain: 0.3,
        release: 0.65,
      },
      modulationEnvelope: {
        attack: 0.005,
        decay: 0.18,
        sustain: 0.08,
        release: 0.3,
      },
    }).connect(this.pianoFilter);
    this.pianoSynth.volume.value = -8;

    this.padReverb = new Tone.Reverb({
      decay: 2.6,
      preDelay: 0.02,
    }).connect(this.masterGain);
    this.padReverb.wet.value = 0.45;

    this.padFilter = new Tone.Filter(1250, 'lowpass').connect(this.padReverb);
    this.padSynth = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'sawtooth' },
      envelope: {
        attack: 0.22,
        decay: 0.45,
        sustain: 0.6,
        release: 1.4,
      },
    }).connect(this.padFilter);
    this.padSynth.volume.value = -13;

    this.bellSynth = new Tone.PolySynth(Tone.FMSynth, {
      harmonicity: 3.01,
      modulationIndex: 7.5,
      oscillator: { type: 'sine' },
      modulation: { type: 'sine' },
      envelope: {
        attack: 0.002,
        decay: 0.65,
        sustain: 0.04,
        release: 0.9,
      },
      modulationEnvelope: {
        attack: 0.001,
        decay: 0.3,
        sustain: 0.02,
        release: 0.35,
      },
    }).connect(this.masterGain);
    this.bellSynth.volume.value = -10;

    this.dmBassSynth = new Tone.MonoSynth({
      oscillator: { type: 'sawtooth' },
      envelope: {
        attack: 0.004,
        decay: 0.22,
        sustain: 0.18,
        release: 0.16,
      },
      filter: {
        Q: 5.5,
        type: 'lowpass',
        rolloff: -24,
      },
      filterEnvelope: {
        attack: 0.005,
        decay: 0.14,
        sustain: 0.1,
        release: 0.12,
        baseFrequency: 110,
        octaves: 3.4,
      },
    }).connect(this.masterGain);
    this.dmBassSynth.volume.value = -8;

    this.dmLeadDelay = new Tone.FeedbackDelay({
      delayTime: '8n.',
      feedback: 0.24,
    }).connect(this.masterGain);
    this.dmLeadDelay.wet.value = 0.22;

    this.dmLeadChorus = new Tone.Chorus({
      frequency: 2.2,
      delayTime: 3.5,
      depth: 0.65,
      spread: 180,
    })
      .connect(this.dmLeadDelay)
      .start();
    this.dmLeadChorus.wet.value = 0.55;

    this.dmLeadFilter = new Tone.Filter(3600, 'lowpass').connect(
      this.dmLeadChorus,
    );
    this.dmLeadSynth = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'sawtooth' },
      envelope: {
        attack: 0.012,
        decay: 0.26,
        sustain: 0.45,
        release: 0.38,
      },
    }).connect(this.dmLeadFilter);
    this.dmLeadSynth.volume.value = -11;

    this.dmStringsReverb = new Tone.Reverb({
      decay: 3.2,
      preDelay: 0.025,
    }).connect(this.masterGain);
    this.dmStringsReverb.wet.value = 0.5;

    this.dmStringsFilter = new Tone.Filter(1450, 'lowpass').connect(
      this.dmStringsReverb,
    );
    this.dmStringsSynth = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'sawtooth' },
      envelope: {
        attack: 0.35,
        decay: 0.5,
        sustain: 0.65,
        release: 1.8,
      },
    }).connect(this.dmStringsFilter);
    this.dmStringsSynth.volume.value = -14;

    this.dmBrassSynth = new Tone.PolySynth(Tone.MonoSynth, {
      oscillator: { type: 'sawtooth' },
      envelope: {
        attack: 0.025,
        decay: 0.3,
        sustain: 0.55,
        release: 0.35,
      },
      filter: {
        Q: 2.2,
        type: 'lowpass',
        rolloff: -12,
      },
      filterEnvelope: {
        attack: 0.035,
        decay: 0.35,
        sustain: 0.4,
        release: 0.3,
        baseFrequency: 260,
        octaves: 3.8,
      },
    }).connect(this.masterGain);
    this.dmBrassSynth.volume.value = -11;

    this.dmSnareReverb = new Tone.Reverb({
      decay: 0.55,
      preDelay: 0.005,
    }).connect(this.masterGain);
    this.dmSnareReverb.wet.value = 0.42;

    this.dmSnareFilter = new Tone.Filter(650, 'highpass').connect(
      this.dmSnareReverb,
    );
    this.dmSnareSynth = new Tone.NoiseSynth({
      noise: { type: 'white' },
      envelope: {
        attack: 0.001,
        decay: 0.2,
        sustain: 0.02,
        release: 0.12,
      },
    }).connect(this.dmSnareFilter);
    this.dmSnareSynth.volume.value = -8;

    this.choirReverb = new Tone.Reverb({
      decay: 3.4,
      preDelay: 0.03,
    }).connect(this.masterGain);
    this.choirReverb.wet.value = 0.52;

    this.choirFilterMix = new Tone.Gain(0.75).connect(this.choirReverb);
    this.choirFormant1 = new Tone.Filter({
      frequency: 650,
      type: 'bandpass',
      Q: 3.0,
    }).connect(this.choirFilterMix);
    this.choirFormant2 = new Tone.Filter({
      frequency: 1150,
      type: 'bandpass',
      Q: 3.5,
    }).connect(this.choirFilterMix);

    this.choirSynth = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'sawtooth' },
      envelope: {
        attack: 0.42,
        decay: 0.5,
        sustain: 0.72,
        release: 1.8,
      },
    });
    this.choirSynth.connect(this.choirFormant1);
    this.choirSynth.connect(this.choirFormant2);
    this.choirSynth.volume.value = -8;
  }

  private emitSamplesStatus(): void {
    if (this.sampleStatusListeners.size === 0) return;
    const report = this.getSamplesStatus();
    for (const listener of this.sampleStatusListeners) {
      listener(report);
    }
  }

  private setSampleState(
    key: SampleInstrumentKey,
    state: SampleLoadState,
    loadedCount: number,
    totalCount?: number,
  ): void {
    const current = this.sampleStates[key];
    this.sampleStates[key] = {
      ...current,
      state,
      loadedCount,
      totalCount: totalCount ?? current.totalCount,
      usingFallback: state === 'fallback',
    };
    this.emitSamplesStatus();
  }

  private warnSampleFallbackOnce(
    key: SampleInstrumentKey,
    message: string,
  ): void {
    if (this.warnedSampleKeys.has(key)) return;
    this.warnedSampleKeys.add(key);
    console.warn(`[CodeVibe Audio] ${message}`);
  }

  private countLoadedDrums(): number {
    const players = this.drumPlayers;
    if (!players) return 0;

    let loaded = 0;
    for (const key of DRUM_SAMPLE_KEYS) {
      if (!players.has(key)) continue;
      try {
        if (players.player(key).loaded) {
          loaded += 1;
        }
      } catch {
        // Ignorar buffers aún no decodificados
      }
    }
    return loaded;
  }

  private createInstrumentSampler(
    key: Exclude<SampleInstrumentKey, 'drums'>,
    urls: Record<string, string>,
    baseUrl: string,
    destination: Tone.ToneAudioNode,
    volumeDb: number,
    attack: number,
    release: number,
  ): Tone.Sampler {
    const totalCount = Object.keys(urls).length;
    this.setSampleState(key, 'loading', 0, totalCount);

    const sampler = new Tone.Sampler({
      urls,
      baseUrl,
      attack,
      release,
      onload: () => {
        this.setSampleState(key, 'loaded', totalCount, totalCount);
      },
      onerror: (error) => {
        this.warnSampleFallbackOnce(
          key,
          `Muestras de ${SAMPLE_INSTRUMENT_LABELS[key]} no disponibles en ${baseUrl} (${error.message}); usando fallback sintetizado.`,
        );
        this.setSampleState(key, 'fallback', 0, totalCount);
      },
    }).connect(destination);
    sampler.volume.value = volumeDb;
    return sampler;
  }

  private loadPianoFromCdn(destination: Tone.ToneAudioNode): void {
    const cdnTotal = Object.keys(PIANO_CDN_SAMPLE_URLS).length;
    let cdnFailed = false;

    this.setSampleState('piano', 'loading', 0, cdnTotal);

    const cdnSampler = new Tone.Sampler({
      urls: PIANO_CDN_SAMPLE_URLS,
      baseUrl: PIANO_CDN_BASE_URL,
      attack: 0.005,
      release: 0.5,
      onload: () => {
        if (this.pianoSampler !== cdnSampler || cdnFailed) return;
        this.setSampleState('piano', 'loaded', cdnTotal, cdnTotal);
      },
      onerror: (error) => {
        if (this.pianoSampler !== cdnSampler || cdnFailed) return;
        cdnFailed = true;
        this.warnSampleFallbackOnce(
          'piano',
          `Muestras de piano no disponibles ni en /samples/piano/ ni en CDN Salamander (${error.message}); usando fallback sintetizado.`,
        );
        this.setSampleState('piano', 'fallback', 0, cdnTotal);
      },
    }).connect(destination);
    cdnSampler.volume.value = -6;
    this.pianoSampler = cdnSampler;
  }

  private loadPianoSampler(destination: Tone.ToneAudioNode): void {
    const localTotal = Object.keys(PIANO_SAMPLE_URLS).length;
    let cdnFallbackTriggered = false;

    this.setSampleState('piano', 'loading', 0, localTotal);

    const localSampler = new Tone.Sampler({
      urls: PIANO_SAMPLE_URLS,
      baseUrl: '/samples/piano/',
      attack: 0.005,
      release: 0.5,
      onload: () => {
        if (this.pianoSampler !== localSampler) return;
        this.setSampleState('piano', 'loaded', localTotal, localTotal);
      },
      onerror: () => {
        if (cdnFallbackTriggered || this.pianoSampler !== localSampler) return;
        cdnFallbackTriggered = true;
        localSampler.dispose();
        // Si faltan muestras locales en /samples/piano/, intenta Salamander Grand Piano desde CDN.
        this.loadPianoFromCdn(destination);
      },
    }).connect(destination);
    localSampler.volume.value = -6;
    this.pianoSampler = localSampler;
  }

  private ensureSamplesLoaded(): void {
    this.ensureAudioGraph();
    if (this.samplesInitialized || !this.masterGain) {
      return;
    }

    this.samplesInitialized = true;
    this.setSampleState('drums', 'loading', 0);

    this.drumPlayers = new Tone.Players({
      urls: DRUM_SAMPLE_URLS,
      baseUrl: '/samples/drums/',
      onload: () => {
        const loadedCount = this.countLoadedDrums();
        this.setSampleState(
          'drums',
          loadedCount === DRUM_SAMPLE_KEYS.length ? 'loaded' : 'fallback',
          loadedCount,
        );
      },
      onerror: (error) => {
        const loadedCount = this.countLoadedDrums();
        this.warnSampleFallbackOnce(
          'drums',
          `Faltan muestras .mp3 en /samples/drums/ (${error.message}); usando sintetizadores de batería como fallback.`,
        );
        this.setSampleState('drums', 'fallback', loadedCount);
      },
    }).connect(this.masterGain);
    this.drumPlayers.volume.value = -4;

    this.loadPianoSampler(this.pianoFilter ?? this.masterGain);

    this.guitarSampler = this.createInstrumentSampler(
      'guitar',
      GUITAR_SAMPLE_URLS,
      '/samples/guitar/',
      this.masterGain,
      -5,
      0.004,
      0.45,
    );

    this.electricGuitarSampler = this.createInstrumentSampler(
      'electric-guitar',
      ELECTRIC_GUITAR_SAMPLE_URLS,
      '/samples/electric-guitar/',
      this.electricCabinetFilter ?? this.masterGain,
      -6,
      0.004,
      0.4,
    );
  }

  setAudioMode(mode: AudioEngineMode): void {
    this.audioMode = mode;
    if (mode === 'samples') {
      this.ensureSamplesLoaded();
    }
    this.emitSamplesStatus();
  }

  getAudioMode(): AudioEngineMode {
    return this.audioMode;
  }

  getSamplesStatus(): SamplesStatusReport {
    const drumsLoaded = this.drumPlayers
      ? this.countLoadedDrums()
      : this.sampleStates.drums.loadedCount;

    const instruments: Record<SampleInstrumentKey, SampleInstrumentStatus> = {
      drums: {
        ...this.sampleStates.drums,
        loadedCount: drumsLoaded,
      },
      piano: { ...this.sampleStates.piano },
      guitar: { ...this.sampleStates.guitar },
      'electric-guitar': { ...this.sampleStates['electric-guitar'] },
    };

    const list = Object.values(instruments);
    const loadedInstruments = list
      .filter((item) => item.state === 'loaded')
      .map((item) => item.key);
    const fallbackInstruments = list
      .filter((item) => item.usingFallback)
      .map((item) => item.key);
    const anyLoading = list.some((item) => item.state === 'loading');

    return {
      mode: this.audioMode,
      anyLoading,
      allReady:
        list.length > 0 && loadedInstruments.length === list.length && !anyLoading,
      loadedInstruments,
      fallbackInstruments,
      instruments,
    };
  }

  subscribeSamplesStatus(
    listener: (status: SamplesStatusReport) => void,
  ): () => void {
    this.sampleStatusListeners.add(listener);
    return () => {
      this.sampleStatusListeners.delete(listener);
    };
  }

  setOnNoteListener(listener: NoteListener): () => void {
    this.onNoteListener = listener;
    return () => {
      if (this.onNoteListener === listener) {
        this.onNoteListener = null;
      }
    };
  }

  private scheduleNoteEmit(
    note: string,
    instrument: string,
    time: number,
  ): void {
    if (!this.onNoteListener) {
      return;
    }
    Tone.getDraw().schedule(() => {
      if (!this.isRunning || !this.onNoteListener) {
        return;
      }
      this.onNoteListener({ note, instrument, time });
    }, time);
  }

  private triggerDrumLayer(
    sampleKey: DrumSampleKey,
    time: number,
    synthFallback: () => void,
    emitFallback = true,
  ): void {
    if (this.audioMode === 'samples' && this.drumPlayers?.has(sampleKey)) {
      try {
        const player = this.drumPlayers.player(sampleKey);
        if (player.loaded) {
          player.start(time);
          this.scheduleNoteEmit(DRUM_DISPLAY_NOTES[sampleKey], 'drums', time);
          return;
        }
      } catch (error) {
        this.warnSampleFallbackOnce(
          'drums',
          `No se pudo disparar el sample "${sampleKey}", usando sintetizador: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }

    synthFallback();
    if (emitFallback) {
      this.scheduleNoteEmit(DRUM_DISPLAY_NOTES[sampleKey], 'drums', time);
    }
  }

  private triggerSamplerOrSynth(
    sampleKey: Exclude<SampleInstrumentKey, 'drums'>,
    sampler: Tone.Sampler | null,
    duration: '8n' | '4n' | '16n.',
    time: number,
    note: string,
    synthFallback: () => void,
  ): void {
    if (
      this.audioMode === 'samples' &&
      this.sampleStates[sampleKey].state === 'loaded' &&
      sampler &&
      sampler.loaded
    ) {
      try {
        sampler.triggerAttackRelease(note, duration, time);
        return;
      } catch (error) {
        this.warnSampleFallbackOnce(
          sampleKey,
          `No se pudo reproducir el sampler "${sampleKey}", usando fallback sintetizado: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }

    synthFallback();
  }

  private getSpeechSynthesis(): SpeechSynthesis | null {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return null;
    }
    return window.speechSynthesis;
  }

  private cancelSpeech(): void {
    this.getSpeechSynthesis()?.cancel();
  }

  private triggerSpeechPhrase(phrase: string, time?: number): void {
    const synth = this.getSpeechSynthesis();
    if (!synth || !this.isRunning || this.spokenOnce.has(phrase)) {
      return;
    }
    this.spokenOnce.add(phrase);

    if (synth.speaking || synth.pending) {
      synth.cancel();
    }
    const utterance = new SpeechSynthesisUtterance(phrase);
    utterance.rate = 0.98;
    utterance.pitch = 0.92;
    synth.speak(utterance);

    if (this.onNoteListener && typeof time === 'number') {
      this.onNoteListener({ note: 'VOX', instrument: 'speak', time });
    }
  }

  private clearSequences(): void {
    for (const seq of this.activeSequences) {
      seq.stop();
      seq.dispose();
    }
    this.activeSequences = [];
  }

  private addBinarySequence(
    pattern: number[],
    subdivision: '8n' | '16n',
    onHit: (time: number) => void,
  ): void {
    const seq = new Tone.Sequence(
      (time, hit) => {
        if (hit) {
          onHit(time);
        }
      },
      pattern,
      subdivision,
    ).start(0);
    this.activeSequences.push(seq);
  }

  private async awaitRequiredReverbs(parsed: AudioParseResult): Promise<void> {
    const usesInstrument = (target: MelodyInstrument) =>
      parsed.melodyLayers.some((layer) => layer.instrument === target);

    const pending: Promise<void>[] = [];
    if (usesInstrument('electric-guitar') && this.electricReverb) {
      pending.push(this.electricReverb.ready);
    }
    if (usesInstrument('pad') && this.padReverb) {
      pending.push(this.padReverb.ready);
    }
    if (usesInstrument('dm-strings') && this.dmStringsReverb) {
      pending.push(this.dmStringsReverb.ready);
    }
    if (usesInstrument('choir') && this.choirReverb) {
      pending.push(this.choirReverb.ready);
    }
    if (parsed.hasDmSnare && this.dmSnareReverb) {
      pending.push(this.dmSnareReverb.ready);
    }

    if (pending.length > 0) {
      await Promise.all(pending);
    }
  }

  private resolveLayerTrigger(
    layer: MelodyLayer,
  ): ((time: number, note: string) => void) | null {
    switch (layer.instrument) {
      case 'guitar':
      case 'pluck': {
        const guitar = this.guitarSynth;
        return (time, note) =>
          this.triggerSamplerOrSynth(
            'guitar',
            this.guitarSampler,
            '8n',
            time,
            note,
            () => {
              guitar?.triggerAttack(note, time);
            },
          );
      }
      case 'electric-guitar': {
        const electricGuitar = this.electricGuitarSynth;
        return (time, note) =>
          this.triggerSamplerOrSynth(
            'electric-guitar',
            this.electricGuitarSampler,
            '8n',
            time,
            note,
            () => {
              electricGuitar?.triggerAttackRelease(note, '16n.', time);
            },
          );
      }
      case 'piano':
      case 'rhodes': {
        const piano = this.pianoSynth;
        return (time, note) =>
          this.triggerSamplerOrSynth(
            'piano',
            this.pianoSampler,
            '8n',
            time,
            note,
            () => {
              piano?.triggerAttackRelease(note, '8n', time);
            },
          );
      }
      case 'pad': {
        const pad = this.padSynth;
        return pad
          ? (time, note) => pad.triggerAttackRelease(note, '4n', time)
          : null;
      }
      case 'bell': {
        const bell = this.bellSynth;
        return bell
          ? (time, note) => bell.triggerAttackRelease(note, '8n', time)
          : null;
      }
      case 'dm-bass': {
        const dmBass = this.dmBassSynth;
        return dmBass
          ? (time, note) => dmBass.triggerAttackRelease(note, '16n.', time)
          : null;
      }
      case 'dm-lead': {
        const dmLead = this.dmLeadSynth;
        return dmLead
          ? (time, note) => dmLead.triggerAttackRelease(note, '8n', time)
          : null;
      }
      case 'dm-strings': {
        const dmStrings = this.dmStringsSynth;
        return dmStrings
          ? (time, note) => dmStrings.triggerAttackRelease(note, '4n', time)
          : null;
      }
      case 'dm-brass': {
        const dmBrass = this.dmBrassSynth;
        return dmBrass
          ? (time, note) => dmBrass.triggerAttackRelease(note, '8n', time)
          : null;
      }
      case 'choir': {
        const choir = this.choirSynth;
        return choir
          ? (time, note) => choir.triggerAttackRelease(note, '2n', time)
          : null;
      }
      default: {
        const melody = this.melodySynth;
        if (!melody) return null;
        melody.set({ oscillator: { type: layer.waveform } });
        return (time, note) => melody.triggerAttackRelease(note, '8n', time);
      }
    }
  }

  async start(code: string, bpm: number): Promise<AudioParseResult> {
    const parsed = parseCodeToPattern(code);

    await Tone.start();
    this.ensureAudioGraph();
    this.stop();
    if (this.audioMode === 'samples') {
      // Inicia descarga en segundo plano sin bloquear el arranque del transporte
      this.ensureSamplesLoaded();
    }
    await this.awaitRequiredReverbs(parsed);

    const transport = Tone.getTransport();
    transport.bpm.value = bpm;

    if (parsed.hasKick && this.kickSynth) {
      const kick = this.kickSynth;
      this.addBinarySequence([1, 0, 1, 0, 1, 0, 1, 0], '8n', (time) =>
        this.triggerDrumLayer('bd', time, () =>
          kick.triggerAttackRelease('C1', '8n', time),
        ),
      );
    }

    if (parsed.hasAcousticSnare && this.snareSynth) {
      const snare = this.snareSynth;
      this.addBinarySequence([0, 0, 1, 0, 0, 0, 1, 0], '8n', (time) =>
        this.triggerDrumLayer('sd', time, () =>
          snare.triggerAttackRelease('16n', time),
        ),
      );
    }

    if (parsed.hasClap && this.snareSynth) {
      const snare = this.snareSynth;
      this.addBinarySequence([0, 0, 1, 0, 0, 0, 1, 0], '8n', (time) =>
        this.triggerDrumLayer(
          'cp',
          time,
          () => {
            if (!parsed.hasAcousticSnare) {
              snare.triggerAttackRelease('16n', time);
            }
          },
          !parsed.hasAcousticSnare,
        ),
      );
    }

    if (parsed.hasDmSnare && this.dmSnareSynth) {
      const dmSnare = this.dmSnareSynth;
      this.addBinarySequence([0, 0, 1, 0, 0, 0, 1, 0], '8n', (time) => {
        dmSnare.triggerAttackRelease('16n', time);
        this.scheduleNoteEmit('SD', 'dm-snare', time);
      });
    }

    if (parsed.hasHihat && this.hihatSynth) {
      const hihat = this.hihatSynth;
      const pattern =
        parsed.hihatSubdivision === '16n'
          ? [1, 1, 1, 1, 1, 1, 1, 1]
          : [1, 1, 1, 1];
      this.addBinarySequence(pattern, parsed.hihatSubdivision, (time) =>
        this.triggerDrumLayer('hh', time, () =>
          hihat.triggerAttackRelease('32n', time),
        ),
      );
    }

    if (parsed.hasOpenHat && this.openHatSynth) {
      const openHat = this.openHatSynth;
      this.addBinarySequence([0, 1, 0, 1, 0, 1, 0, 1], '8n', (time) =>
        this.triggerDrumLayer('oh', time, () =>
          openHat.triggerAttackRelease('8n', time),
        ),
      );
    }

    if (parsed.hasRim && this.rimSynth) {
      const rim = this.rimSynth;
      this.addBinarySequence([0, 0, 1, 0, 0, 1, 0, 0], '8n', (time) =>
        this.triggerDrumLayer('rim', time, () =>
          rim.triggerAttackRelease('F4', '32n', time),
        ),
      );
    }

    if (parsed.hasShaker && this.shakerSynth) {
      const shaker = this.shakerSynth;
      this.addBinarySequence([1, 0, 1, 1, 1, 0, 1, 1], '16n', (time) =>
        this.triggerDrumLayer('shaker', time, () =>
          shaker.triggerAttackRelease('32n', time),
        ),
      );
    }

    for (const layer of parsed.melodyLayers) {
      if (layer.notes.length === 0) continue;
      const triggerNote = this.resolveLayerTrigger(layer);
      if (!triggerNote) continue;

      const subdivision: '8n' | '4n' =
        layer.instrument === 'dm-strings' ||
        layer.instrument === 'pad' ||
        layer.instrument === 'choir'
          ? '4n'
          : '8n';

      const layerSeq = new Tone.Sequence(
        (time, note) => {
          if (note) {
            triggerNote(time, note);
            this.scheduleNoteEmit(note, layer.instrument, time);
          }
        },
        layer.notes,
        subdivision,
      ).start(0);
      this.activeSequences.push(layerSeq);
    }

    if (parsed.speechPhrases.length > 0 && this.getSpeechSynthesis()) {
      const speechSteps: Array<string | null> = parsed.speechPhrases.flatMap(
        (phrase) => [phrase, null],
      );
      const speechSeq = new Tone.Sequence(
        (time, phrase) => {
          if (!phrase) return;
          Tone.getDraw().schedule(() => {
            this.triggerSpeechPhrase(phrase, time);
          }, time);
        },
        speechSteps,
        '1m',
      ).start(0);
      this.activeSequences.push(speechSeq);
    }

    transport.start('+0.05');
    this.isRunning = true;

    return parsed;
  }

  stop(): void {
    const transport = Tone.getTransport();
    transport.stop();
    transport.position = 0;
    Tone.getDraw().cancel(0);
    this.clearSequences();
    this.cancelSpeech();
    this.spokenOnce.clear();
    this.drumPlayers?.stopAll();
    this.pianoSampler?.releaseAll();
    this.guitarSampler?.releaseAll();
    this.electricGuitarSampler?.releaseAll();
    this.melodySynth?.releaseAll();
    this.pianoSynth?.releaseAll();
    this.padSynth?.releaseAll();
    this.bellSynth?.releaseAll();
    this.dmLeadSynth?.releaseAll();
    this.dmStringsSynth?.releaseAll();
    this.dmBrassSynth?.releaseAll();
    this.choirSynth?.releaseAll();
    this.guitarSynth?.triggerRelease();
    this.electricGuitarSynth?.triggerRelease();
    this.dmBassSynth?.triggerRelease();
    this.dmSnareSynth?.triggerRelease();
    this.isRunning = false;
  }

  async startRecording(): Promise<void> {
    try {
      await Tone.start();
      this.ensureAudioGraph();

      if (!this.recorder) {
        console.warn(
          '[CodeVibe Audio] Tone.Recorder no está disponible en este navegador.',
        );
        this.isRecording = false;
        return;
      }

      if (this.isRecording || this.recorder.state === 'started') {
        return;
      }

      await this.recorder.start();
      this.isRecording = true;
    } catch (error) {
      this.isRecording = false;
      console.warn('[CodeVibe Audio] No se pudo iniciar la grabación:', error);
    }
  }

  async stopRecording(): Promise<Blob | null> {
    if (
      !this.recorder ||
      (!this.isRecording && this.recorder.state === 'stopped')
    ) {
      this.isRecording = false;
      return null;
    }

    try {
      const recording = await this.recorder.stop();
      return recording;
    } catch (error) {
      console.warn('[CodeVibe Audio] Error al detener la grabación:', error);
      return null;
    } finally {
      this.isRecording = false;
    }
  }

  getIsRecording(): boolean {
    if (!this.recorder) {
      return false;
    }
    return this.isRecording && this.recorder.state === 'started';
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
