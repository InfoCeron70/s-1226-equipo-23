export type InstrumentCategory =
  | 'Cuerda pulsada'
  | 'Teclado / Armonía'
  | 'Percusión'
  | 'Synth-Pop'
  | 'Voz / Coros';

export interface InstrumentChip {
  id: string;
  label: string;
  title: string;
  category: InstrumentCategory;
  kind: 'melody' | 'percussion' | 'vocal';
  engine: string;
  description: string;
  props: readonly string[];
  snippet: string;
}

export const INSTRUMENT_CHIPS: readonly InstrumentChip[] = [
  {
    id: 'guitar',
    label: 'guitar',
    title: 'Guitarra Acústica',
    category: 'Cuerda pulsada',
    kind: 'melody',
    engine: 'PluckSynth (Karplus-Strong)',
    description:
      'Cuerda pulsada cálida y orgánica; brilla en arpegios acústicos, folk y lo-fi.',
    props: ['note("e2 g2 a2 b2")', '.sound("guitar")', 'alias: "pluck"', 'rango: E2–E4'],
    snippet: 'note("e2 g2 a2 b2").sound("guitar")',
  },
  {
    id: 'electric-guitar',
    label: 'electric-guitar',
    title: 'Guitarra Eléctrica',
    category: 'Cuerda pulsada',
    kind: 'melody',
    engine: 'MonoSynth (sawtooth) + Distortion + Reverb',
    description:
      'Riff saturado con pegada de púa y cuerpo de amplificador; ideal para rock e indie.',
    props: ['note("e2 e2 g2 a2")', '.sound("electric-guitar")', 'rango: E2–B3'],
    snippet: 'note("e2 e2 g2 a2").sound("electric-guitar")',
  },
  {
    id: 'piano',
    label: 'piano',
    title: 'Piano Eléctrico / Rhodes',
    category: 'Teclado / Armonía',
    kind: 'melody',
    engine: 'PolySynth FM cálido + Lowpass',
    description:
      'Tono campana suave y aterciopelado tipo Rhodes; ideal para acordes lo-fi y chill.',
    props: ['note("c4 e4 g4 b4")', '.sound("piano")', 'alias: "rhodes"', 'rango: F3–B4'],
    snippet: 'note("c4 e4 g4 b4").sound("piano")',
  },
  {
    id: 'pad',
    label: 'pad',
    title: 'Pad Atmosférico',
    category: 'Teclado / Armonía',
    kind: 'melody',
    engine: 'PolySynth + Lowpass + Reverb',
    description:
      'Colchón armónico de ataque lento y cola larga; ideal para ambient y texturas suaves.',
    props: ['note("c4 eb4 g4 bb4")', '.sound("pad")', 'pulso: 4n', 'rango: C3–B4'],
    snippet: 'note("c4 eb4 g4 bb4").sound("pad")',
  },
  {
    id: 'bell',
    label: 'bell',
    title: 'Campana / Xilófono FM',
    category: 'Teclado / Armonía',
    kind: 'melody',
    engine: 'PolySynth (FMSynth armónico)',
    description:
      'Ataque cristalino con armónicos brillantes afinados; destaca en melodías agudas.',
    props: ['note("c5 e5 g5 b5")', '.sound("bell")', 'rango: C4–C6'],
    snippet: 'note("c5 e5 g5 b5").sound("bell")',
  },
  {
    id: 'oh',
    label: 'oh',
    title: 'Open Hi-Hat',
    category: 'Percusión',
    kind: 'percussion',
    engine: 'NoiseSynth (white) + Highpass 6.8 kHz',
    description:
      'Platillo abierto con decaimiento largo en contratiempos; aporta aire en house y lo-fi.',
    props: ['sound("oh")', 'alias: "open-hat"', 'patrón: off-beat (8n)'],
    snippet: 'sound("oh")',
  },
  {
    id: 'rim',
    label: 'rim',
    title: 'Rimshot',
    category: 'Percusión',
    kind: 'percussion',
    engine: 'MembraneSynth + Highpass 420 Hz',
    description:
      'Golpe de aro corto y seco; sustituye a la caja en grooves acústicos y minimal.',
    props: ['sound("rim")', 'alias: "rimshot"', 'patrón: sincopado (8n)'],
    snippet: 'sound("rim")',
  },
  {
    id: 'shaker',
    label: 'shaker',
    title: 'Shaker Orgánico',
    category: 'Percusión',
    kind: 'percussion',
    engine: 'NoiseSynth (pink) + Bandpass 5.2 kHz',
    description:
      'Agitador suave de ruido rosa filtrado; añade movimiento constante a beats chill.',
    props: ['sound("shaker")', 'subdivisión: 16n', 'ideal con: piano / guitar'],
    snippet: 'sound("shaker")',
  },
  {
    id: 'dm-bass',
    label: 'dm-bass',
    title: 'Bajo Darkwave',
    category: 'Synth-Pop',
    kind: 'melody',
    engine: 'MonoSynth (sawtooth) + Filter Q 5.5',
    description:
      'Bajo analógico oscuro, resonante y pulsante; base clásica del synth-pop ochentero.',
    props: ['note("e2 e2 g2 a2")', '.sound("dm-bass")', 'rango: E1–B2'],
    snippet: 'note("e2 e2 g2 a2").sound("dm-bass")',
  },
  {
    id: 'dm-lead',
    label: 'dm-lead',
    title: 'Lead Synth-Pop 80s',
    category: 'Synth-Pop',
    kind: 'melody',
    engine: 'PolySynth + Chorus + FeedbackDelay',
    description:
      'Melodía principal ancha con modulación estéreo y eco; brilla en estribillos darkwave.',
    props: ['note("b4 e5 d5 b4")', '.sound("dm-lead")', 'rango: C4–G5'],
    snippet: 'note("b4 e5 d5 b4").sound("dm-lead")',
  },
  {
    id: 'dm-strings',
    label: 'dm-strings',
    title: 'Cuerdas Darkwave',
    category: 'Synth-Pop',
    kind: 'melody',
    engine: 'PolySynth + Lowpass + Reverb',
    description:
      'Cuerdas sintéticas oscuras de ataque lento; envuelven armonías melancólicas.',
    props: ['note("e3 g3 b3 e4")', '.sound("dm-strings")', 'pulso: 4n', 'rango: E3–E4'],
    snippet: 'note("e3 g3 b3 e4").sound("dm-strings")',
  },
  {
    id: 'dm-brass',
    label: 'dm-brass',
    title: 'Metales Synth-Pop',
    category: 'Synth-Pop',
    kind: 'melody',
    engine: 'PolySynth (MonoSynth sawtooth + FilterEnv)',
    description:
      'Metales sintéticos con apertura rápida de filtro en el ataque; perfectos para acentos 80s.',
    props: ['note("e4 g4 b4 d5")', '.sound("dm-brass")', 'rango: C4–E5'],
    snippet: 'note("e4 g4 b4 d5").sound("dm-brass")',
  },
  {
    id: 'dm-snare',
    label: 'dm-snare',
    title: 'Caja Industrial',
    category: 'Percusión',
    kind: 'percussion',
    engine: 'NoiseSynth + Highpass + Reverb corta',
    description:
      'Caja contundente con cola reverberante corta; esencial en beats darkwave e industrial.',
    props: ['sound("dm-snare")', 'reverb: 0.55s', 'tiempos: 2 y 4'],
    snippet: 'sound("dm-snare")',
  },
  {
    id: 'choir',
    label: 'choir',
    title: 'Coro Sintético',
    category: 'Voz / Coros',
    kind: 'vocal',
    engine: 'PolySynth + Formantes (Bandpass x2) + Reverb',
    description:
      'Pad vocal sintético con resonancia de formantes tipo "ooo/aaa"; ideal para intros épicas y darkwave.',
    props: ['note("c3 e3 g3")', '.sound("choir")', '.gain(0.55)', 'rango: C3–C4'],
    snippet: 'note("c3 e3 g3").sound("choir").gain(0.55)',
  },
  {
    id: 'speak',
    label: 'speak',
    title: 'Voz Sintetizada',
    category: 'Voz / Coros',
    kind: 'vocal',
    engine: 'Web Speech API (SpeechSynthesis)',
    description:
      'Locuta texto sintetizado cada 2 ciclos sobre el beat sin micrófono ni audios externos.',
    props: ['speak("texto")', 'ciclo: cada 2 compases', 'sin micrófono'],
    snippet: 'speak("welcome to code vibe")',
  },
];

/**
 * Inserta un snippet dentro de `stack(...)` si el editor ya usa esa estructura,
 * o lo añade en una nueva línea sin sobrescribir el patrón actual.
 */
export function insertSnippetIntoCode(
  currentCode: string,
  snippet: string,
): string {
  const trimmed = currentCode.trim();
  if (!trimmed) {
    return snippet;
  }

  const stackMatch = currentCode.match(
    /^([\s\S]*\bstack\s*\()([\s\S]*?)(\n?[ \t]*\)\s*;?\s*)$/,
  );

  if (stackMatch) {
    const [, prefix, body, suffix] = stackMatch;
    const bodyTrimmedEnd = body.trimEnd();
    const cleanSuffix = suffix.startsWith('\n') ? suffix : `\n${suffix}`;

    if (!bodyTrimmedEnd.trim()) {
      return `${prefix}\n  ${snippet}${cleanSuffix}`;
    }

    const lines = bodyTrimmedEnd.split('\n');
    const lastIdx = lines.length - 1;
    const lastLine = lines[lastIdx];
    const trimmedLast = lastLine.trim();

    if (
      trimmedLast.length > 0 &&
      !trimmedLast.endsWith(',') &&
      !trimmedLast.startsWith('//')
    ) {
      const commentIdx = lastLine.indexOf('//');
      lines[lastIdx] =
        commentIdx >= 0
          ? `${lastLine.slice(0, commentIdx).trimEnd()}, ${lastLine.slice(commentIdx)}`
          : `${lastLine},`;
    }

    return `${prefix}${lines.join('\n')}\n  ${snippet}${cleanSuffix}`;
  }

  return `${currentCode.trimEnd()}\n${snippet}`;
}
