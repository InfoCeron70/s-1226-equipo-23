import * as Tone from 'tone';

export type SynthWaveform = 'sine' | 'triangle' | 'sawtooth' | 'square';
export type GuitarInstrument = 'guitar' | 'pluck' | 'electric-guitar';
export type ExtendedInstrument = 'piano' | 'rhodes' | 'pad' | 'bell';
export type DarkwaveInstrument =
  | 'dm-bass'
  | 'dm-lead'
  | 'dm-strings'
  | 'dm-brass';
export type MelodyInstrument =
  | SynthWaveform
  | GuitarInstrument
  | ExtendedInstrument
  | DarkwaveInstrument;

export interface MelodyLayer {
  instrument: MelodyInstrument;
  waveform: SynthWaveform;
  notes: string[];
}

export interface AudioParseResult {
  hasKick: boolean;
  hasSnare: boolean;
  hasDmSnare: boolean;
  hasHihat: boolean;
  hasOpenHat: boolean;
  hasRim: boolean;
  hasShaker: boolean;
  hihatSubdivision: '8n' | '16n';
  notes: string[];
  waveform: SynthWaveform;
  instrument: MelodyInstrument;
  melodyLayers: MelodyLayer[];
  usedFallback: boolean;
  summary: string;
}

const DEFAULT_FALLBACK_NOTES = ['C4', 'E4', 'G4', 'A4'];
const DEFAULT_GUITAR_NOTES = ['E2', 'G2', 'A2', 'B2'];
const DEFAULT_DARKWAVE_NOTES: Partial<Record<DarkwaveInstrument, string[]>> = {
  'dm-bass': ['E2', 'E2', 'G2', 'A2'],
  'dm-lead': ['B4', 'E5', 'D5', 'B4'],
  'dm-strings': ['E3', 'G3', 'B3', 'E4'],
  'dm-brass': ['E4', 'G4', 'B4', 'D5'],
};
const MAX_PARSED_NOTES = 16;

const NOTE_REGEX = /\b([a-gA-G](?:#|b)?[1-7])\b/g;
const NOTE_CALL_REGEX = /\bnote\s*\(\s*(['"`])([\s\S]*?)\1\s*\)/gi;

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
  if (
    instrument === 'guitar' ||
    instrument === 'pluck' ||
    instrument === 'electric-guitar'
  ) {
    return DEFAULT_GUITAR_NOTES;
  }
  return DEFAULT_FALLBACK_NOTES;
}

export function parseCodeToPattern(code: string): AudioParseResult {
  const cleanCode = sanitizeAndValidateCode(code);

  let hasKick = /\b(kick|bd)\b/i.test(cleanCode);
  const hasDmSnare = /\bdm[-_\s]?snare\b/i.test(cleanCode);
  const codeWithoutDmSnare = cleanCode.replace(/\bdm[-_\s]?snare\b/gi, ' ');
  let hasSnare = /\b(snare|sd|cp|clap)\b/i.test(codeWithoutDmSnare);
  let hasHihat = /\b(hihat|hi-hat|hh|hat)\b/i.test(cleanCode);
  const hasOpenHat = /\b(oh|open[-_\s]?hat)\b/i.test(cleanCode);
  const hasRim = /\b(rim|rimshot)\b/i.test(cleanCode);
  const hasShaker = /\bshaker\b/i.test(cleanCode);
  const hihatSubdivision: '8n' | '16n' = /hh\*16/i.test(cleanCode) ? '16n' : '8n';

  const melodyLayers: MelodyLayer[] = [];
  for (const match of cleanCode.matchAll(NOTE_CALL_REGEX)) {
    const soundArg = extractChainedSoundArg(
      cleanCode,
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
    instrument = detectInstrument(cleanCode);
    waveform = resolveEffectiveWaveform(cleanCode, instrument);
    notes = extractNotesFromSegment(cleanCode);

    const hasSynthKeyword =
      /\b(synth|play|note|sawtooth|square|triangle|sine|guitar|pluck|piano|rhodes|pad|bell)\b|\b(electric[-_\s]?guitar|dm[-_\s]?(bass|lead|strings?|brass))\b/i.test(
        cleanCode,
      );

    const isNamedInstrument = INSTRUMENT_MATCHERS.some(
      (item) => item.instrument === instrument,
    );

    if (isNamedInstrument && notes.length === 0) {
      notes.push(...getDefaultNotesForInstrument(instrument));
      if (!hasPercussion) {
        hasKick = true;
        hasHihat = true;
      }
    } else if (!hasPercussion && notes.length === 0) {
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
  if (hasSnare) activeParts.push('Snare');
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

  const summary = usedFallback
    ? 'Beat base amigable'
    : activeParts.join(' · ');

  return {
    hasKick,
    hasSnare,
    hasDmSnare,
    hasHihat,
    hasOpenHat,
    hasRim,
    hasShaker,
    hihatSubdivision,
    notes,
    waveform,
    instrument,
    melodyLayers,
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
        return guitar ? (time, note) => guitar.triggerAttack(note, time) : null;
      }
      case 'electric-guitar': {
        const electricGuitar = this.electricGuitarSynth;
        return electricGuitar
          ? (time, note) =>
              electricGuitar.triggerAttackRelease(note, '16n.', time)
          : null;
      }
      case 'piano':
      case 'rhodes': {
        const piano = this.pianoSynth;
        return piano
          ? (time, note) => piano.triggerAttackRelease(note, '8n', time)
          : null;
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
    await this.awaitRequiredReverbs(parsed);

    const transport = Tone.getTransport();
    transport.bpm.value = bpm;

    if (parsed.hasKick && this.kickSynth) {
      const kick = this.kickSynth;
      this.addBinarySequence([1, 0, 1, 0, 1, 0, 1, 0], '8n', (time) =>
        kick.triggerAttackRelease('C1', '8n', time),
      );
    }

    if (parsed.hasSnare && this.snareSynth) {
      const snare = this.snareSynth;
      this.addBinarySequence([0, 0, 1, 0, 0, 0, 1, 0], '8n', (time) =>
        snare.triggerAttackRelease('16n', time),
      );
    }

    if (parsed.hasDmSnare && this.dmSnareSynth) {
      const dmSnare = this.dmSnareSynth;
      this.addBinarySequence([0, 0, 1, 0, 0, 0, 1, 0], '8n', (time) =>
        dmSnare.triggerAttackRelease('16n', time),
      );
    }

    if (parsed.hasHihat && this.hihatSynth) {
      const hihat = this.hihatSynth;
      const pattern =
        parsed.hihatSubdivision === '16n'
          ? [1, 1, 1, 1, 1, 1, 1, 1]
          : [1, 1, 1, 1];
      this.addBinarySequence(pattern, parsed.hihatSubdivision, (time) =>
        hihat.triggerAttackRelease('32n', time),
      );
    }

    if (parsed.hasOpenHat && this.openHatSynth) {
      const openHat = this.openHatSynth;
      this.addBinarySequence([0, 1, 0, 1, 0, 1, 0, 1], '8n', (time) =>
        openHat.triggerAttackRelease('8n', time),
      );
    }

    if (parsed.hasRim && this.rimSynth) {
      const rim = this.rimSynth;
      this.addBinarySequence([0, 0, 1, 0, 0, 1, 0, 0], '8n', (time) =>
        rim.triggerAttackRelease('F4', '32n', time),
      );
    }

    if (parsed.hasShaker && this.shakerSynth) {
      const shaker = this.shakerSynth;
      this.addBinarySequence([1, 0, 1, 1, 1, 0, 1, 1], '16n', (time) =>
        shaker.triggerAttackRelease('32n', time),
      );
    }

    for (const layer of parsed.melodyLayers) {
      if (layer.notes.length === 0) continue;
      const triggerNote = this.resolveLayerTrigger(layer);
      if (!triggerNote) continue;

      const subdivision: '8n' | '4n' =
        layer.instrument === 'dm-strings' || layer.instrument === 'pad'
          ? '4n'
          : '8n';

      const layerSeq = new Tone.Sequence(
        (time, note) => {
          if (note) {
            triggerNote(time, note);
          }
        },
        layer.notes,
        subdivision,
      ).start(0);
      this.activeSequences.push(layerSeq);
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
    this.pianoSynth?.releaseAll();
    this.padSynth?.releaseAll();
    this.bellSynth?.releaseAll();
    this.dmLeadSynth?.releaseAll();
    this.dmStringsSynth?.releaseAll();
    this.dmBrassSynth?.releaseAll();
    this.guitarSynth?.triggerRelease();
    this.electricGuitarSynth?.triggerRelease();
    this.dmBassSynth?.triggerRelease();
    this.dmSnareSynth?.triggerRelease();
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
