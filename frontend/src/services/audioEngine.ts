import * as Tone from 'tone';

export type SynthWaveform = 'sine' | 'triangle' | 'sawtooth' | 'square';
export type GuitarInstrument = 'guitar' | 'pluck' | 'electric-guitar';
export type ExtendedInstrument = 'piano' | 'rhodes' | 'pad' | 'bell';
export type MelodyInstrument =
  | SynthWaveform
  | GuitarInstrument
  | ExtendedInstrument;

export interface AudioParseResult {
  hasKick: boolean;
  hasSnare: boolean;
  hasHihat: boolean;
  hasOpenHat: boolean;
  hasRim: boolean;
  hasShaker: boolean;
  hihatSubdivision: '8n' | '16n';
  notes: string[];
  waveform: SynthWaveform;
  instrument: MelodyInstrument;
  usedFallback: boolean;
  summary: string;
}

const DEFAULT_FALLBACK_NOTES = ['C4', 'E4', 'G4', 'A4'];
const DEFAULT_GUITAR_NOTES = ['E2', 'G2', 'A2', 'B2'];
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

const INSTRUMENT_MATCHERS: ReadonlyArray<{
  pattern: RegExp;
  instrument: MelodyInstrument;
  label: string;
}> = [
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
    (instrument === 'electric-guitar' || instrument === 'pad') &&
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

export function parseCodeToPattern(code: string): AudioParseResult {
  const cleanCode = sanitizeAndValidateCode(code);

  let hasKick = /\b(kick|bd)\b/i.test(cleanCode);
  let hasSnare = /\b(snare|sd|cp|clap)\b/i.test(cleanCode);
  let hasHihat = /\b(hihat|hi-hat|hh|hat)\b/i.test(cleanCode);
  const hasOpenHat = /\b(oh|open[-_\s]?hat)\b/i.test(cleanCode);
  const hasRim = /\b(rim|rimshot)\b/i.test(cleanCode);
  const hasShaker = /\bshaker\b/i.test(cleanCode);
  const hihatSubdivision: '8n' | '16n' = /hh\*16/i.test(cleanCode) ? '16n' : '8n';
  const instrument = detectInstrument(cleanCode);
  const waveform = resolveEffectiveWaveform(cleanCode, instrument);

  const notes: string[] = [];
  for (const match of cleanCode.matchAll(NOTE_REGEX)) {
    if (notes.length >= MAX_PARSED_NOTES) break;
    notes.push(normalizeNote(match[1]));
  }

  const hasSynthKeyword =
    /\b(synth|play|note|sawtooth|square|triangle|sine|guitar|pluck|piano|rhodes|pad|bell)\b|\belectric[-_\s]?guitar\b/i.test(
      cleanCode,
    );

  const isNamedInstrument = INSTRUMENT_MATCHERS.some(
    (item) => item.instrument === instrument,
  );
  const isGuitarInstrument =
    instrument === 'guitar' ||
    instrument === 'pluck' ||
    instrument === 'electric-guitar';
  const hasPercussion =
    hasKick || hasSnare || hasHihat || hasOpenHat || hasRim || hasShaker;

  let usedFallback = false;

  if (isNamedInstrument && notes.length === 0) {
    notes.push(
      ...(isGuitarInstrument ? DEFAULT_GUITAR_NOTES : DEFAULT_FALLBACK_NOTES),
    );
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

  const activeParts: string[] = [];
  if (hasKick) activeParts.push('Kick');
  if (hasSnare) activeParts.push('Snare');
  if (hasHihat) activeParts.push('Hi-Hat');
  if (hasOpenHat) activeParts.push('Open Hat');
  if (hasRim) activeParts.push('Rimshot');
  if (hasShaker) activeParts.push('Shaker');
  if (notes.length > 0) {
    activeParts.push(`${getInstrumentLabel(instrument)} (${notes.length} notas)`);
  }

  const summary = usedFallback
    ? 'Beat base amigable'
    : activeParts.join(' · ');

  return {
    hasKick,
    hasSnare,
    hasHihat,
    hasOpenHat,
    hasRim,
    hasShaker,
    hihatSubdivision,
    notes,
    waveform,
    instrument,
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

  private resolveMelodyTrigger(
    parsed: AudioParseResult,
  ): ((time: number, note: string) => void) | null {
    switch (parsed.instrument) {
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
      default: {
        const melody = this.melodySynth;
        if (!melody) return null;
        melody.set({ oscillator: { type: parsed.waveform } });
        return (time, note) => melody.triggerAttackRelease(note, '8n', time);
      }
    }
  }

  async start(code: string, bpm: number): Promise<AudioParseResult> {
    const parsed = parseCodeToPattern(code);

    await Tone.start();
    this.ensureAudioGraph();
    this.stop();

    if (parsed.instrument === 'electric-guitar' && this.electricReverb) {
      await this.electricReverb.ready;
    }
    if (parsed.instrument === 'pad' && this.padReverb) {
      await this.padReverb.ready;
    }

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

    if (parsed.notes.length > 0) {
      const triggerNote = this.resolveMelodyTrigger(parsed);
      if (triggerNote) {
        const melodySeq = new Tone.Sequence(
          (time, note) => {
            if (note) {
              triggerNote(time, note);
            }
          },
          parsed.notes,
          '8n',
        ).start(0);
        this.activeSequences.push(melodySeq);
      }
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
    this.guitarSynth?.triggerRelease();
    this.electricGuitarSynth?.triggerRelease();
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
