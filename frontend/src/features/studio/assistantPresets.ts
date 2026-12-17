import { parseCodeToPattern } from '../../services/audioEngine';

export interface AssistantPreset {
  id: string;
  title: string;
  description: string;
  bpm: number;
  code: string;
  tag: string;
}

export interface AssistantReply {
  explanation: string;
  recommendedPreset?: AssistantPreset;
}

export const ASSISTANT_PRESETS: AssistantPreset[] = [
  {
    id: 'preset-lofi',
    title: 'Beat Lo-Fi 90 BPM',
    tag: 'Chill · Sine',
    description:
      'Acordes cálidos con onda sine y percusión suave para sesiones relajadas.',
    bpm: 90,
    code: `// Beat Lo-Fi 90 BPM — Acordes cálidos
stack(
  sound("kick"),
  sound("snare"),
  sound("hihat"),
  note("C4 Eb4 G4 Bb4 F3 Ab3 C4 Eb4").sound("sine")
)`,
  },
  {
    id: 'preset-synthwave',
    title: 'Arpegio Synthwave',
    tag: 'Retro · Sawtooth',
    description:
      'Arpegio brillante en escala menor con hi-hats en semicorcheas (hh*16).',
    bpm: 118,
    code: `// Arpegio Synthwave — Energía ochentera
stack(
  sound("kick"),
  sound("snare"),
  sound("hh*16"),
  note("A2 C3 E3 G3 A3 E3 C3 E3").sound("sawtooth")
)`,
  },
  {
    id: 'preset-minimal-bass',
    title: 'Bajo Minimalista',
    tag: 'Club · Square',
    description:
      'Línea de bajo hipnótica con onda square y pulso firme para pista.',
    bpm: 128,
    code: `// Bajo Minimalista — Groove hipnótico
stack(
  sound("kick"),
  sound("hihat"),
  note("E2 E2 G2 E2 B1 D2 E2 G2").sound("square")
)`,
  },
  {
    id: 'preset-ambient-arp',
    title: 'Textura Ambient Nocturna',
    tag: 'Ambient · Triangle',
    description:
      'Melodía flotante con timbre triangle y pulso sutil sin caja agresiva.',
    bpm: 82,
    code: `// Textura Ambient Nocturna
stack(
  sound("kick"),
  sound("hihat"),
  note("D4 F#4 A4 C#5 A4 F#4").sound("triangle")
)`,
  },
];

export function explainCurrentCode(code: string, bpm: number): string {
  try {
    const parsed = parseCodeToPattern(code);

    if (parsed.usedFallback) {
      return `A ${bpm} BPM no se detectaron comandos específicos (kick, snare, hihat o notas), por lo que Tone.js reproducirá un beat base amigable. Prueba añadir sound("kick") o note("C4 E4 G4").sound("triangle").`;
    }

    const parts: string[] = [];
    if (parsed.hasKick) parts.push('bombo (kick/bd)');
    if (parsed.hasSnare) parts.push('caja/palmada (snare/cp)');
    if (parsed.hasHihat) {
      parts.push(
        parsed.hihatSubdivision === '16n'
          ? 'hi-hat rápido en semicorcheas (hh*16)'
          : 'hi-hat en corcheas (hh)',
      );
    }
    if (parsed.notes.length > 0) {
      parts.push(
        `sintetizador ${parsed.waveform} tocando ${parsed.notes.length} notas (${parsed.notes.slice(0, 6).join(', ')}${parsed.notes.length > 6 ? '...' : ''})`,
      );
    }

    return `Tu sesión actual a ${bpm} BPM combina: ${parts.join(', ')}. Puedes cambiar el timbre usando sine, triangle, sawtooth o square, o ajustar el tempo en la barra superior.`;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'sintaxis inválida';
    return `Detecté un problema en el código actual (${message}). Revisa que las comillas y paréntesis estén correctamente cerrados antes de reproducir.`;
  }
}

export function generateAssistantReply(
  query: string,
  currentCode: string,
  currentBpm: number,
): AssistantReply {
  const normalized = query.toLowerCase();

  if (/(explic|analiz|que hace|qué hace|actual|código|codigo)/i.test(normalized)) {
    return {
      explanation: explainCurrentCode(currentCode, currentBpm),
    };
  }

  if (/(lofi|lo-fi|chill|suave|relaj|estudio)/i.test(normalized)) {
    const preset = ASSISTANT_PRESETS[0];
    return {
      explanation:
        'Para un vibe Lo-Fi funciona muy bien bajar el tempo alrededor de 85–95 BPM y usar una onda sine con acordes menores suaves.',
      recommendedPreset: preset,
    };
  }

  if (/(synth|80s|arp|arpegio|retro|neon|neón)/i.test(normalized)) {
    const preset = ASSISTANT_PRESETS[1];
    return {
      explanation:
        'El sonido Synthwave cobra vida con un oscilador sawtooth, hi-hats en semicorcheas (hh*16) y un tempo cercano a 118 BPM.',
      recommendedPreset: preset,
    };
  }

  if (/(bajo|bass|minimal|techno|oscuro|club|house)/i.test(normalized)) {
    const preset = ASSISTANT_PRESETS[2];
    return {
      explanation:
        'Para un groove minimalista de club, una onda square en octavas graves (E2, B1) acompañada de kick constante crea mucha pegada.',
      recommendedPreset: preset,
    };
  }

  if (/(ambient|espacial|lento|melod|pad)/i.test(normalized)) {
    const preset = ASSISTANT_PRESETS[3];
    return {
      explanation:
        'Una onda triangle en registro medio (octava 4–5) a 82 BPM genera una atmósfera limpia y espaciosa.',
      recommendedPreset: preset,
    };
  }

  return {
    explanation:
      'Tip generativo: combina capas rítmicas (kick, snare, hihat) con notas musicales entre C2 y C5, y elige entre sine, triangle, sawtooth o square para moldear el carácter del sinte. Aquí tienes una sugerencia lista para probar:',
    recommendedPreset: ASSISTANT_PRESETS[1],
  };
}
