export interface InstrumentChip {
  id: string;
  label: string;
  category: 'melody' | 'percussion';
  snippet: string;
  hint: string;
}

export const INSTRUMENT_CHIPS: readonly InstrumentChip[] = [
  {
    id: 'guitar',
    label: 'guitar',
    category: 'melody',
    snippet: 'note("e2 g2 a2 b2").sound("guitar")',
    hint: 'Cuerda pulsada acústica (alias: pluck)',
  },
  {
    id: 'electric-guitar',
    label: 'electric-guitar',
    category: 'melody',
    snippet: 'note("e2 e2 g2 a2").sound("electric-guitar")',
    hint: 'Guitarra eléctrica sawtooth con Distortion y Reverb',
  },
  {
    id: 'piano',
    label: 'piano',
    category: 'melody',
    snippet: 'note("c4 e4 g4 b4").sound("piano")',
    hint: 'Piano eléctrico cálido FM (alias: rhodes)',
  },
  {
    id: 'pad',
    label: 'pad',
    category: 'melody',
    snippet: 'note("c4 eb4 g4 bb4").sound("pad")',
    hint: 'Pad atmosférico con ataque/release largos y Reverb',
  },
  {
    id: 'bell',
    label: 'bell',
    category: 'melody',
    snippet: 'note("c5 e5 g5 b5").sound("bell")',
    hint: 'Timbre brillante FM tipo campana / xilófono',
  },
  {
    id: 'oh',
    label: 'oh',
    category: 'percussion',
    snippet: 'sound("oh")',
    hint: 'Open hi-hat con decay largo',
  },
  {
    id: 'rim',
    label: 'rim',
    category: 'percussion',
    snippet: 'sound("rim")',
    hint: 'Rimshot corto percusivo',
  },
  {
    id: 'shaker',
    label: 'shaker',
    category: 'percussion',
    snippet: 'sound("shaker")',
    hint: 'Shaker suave de ruido filtrado',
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
