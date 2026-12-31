import { mockAssistantPresets } from '../data/mockData';
import type { AssistantPresetItem } from '../types';
import {
  parseCodeToPattern,
  type MelodyInstrument,
  type SynthWaveform,
} from './audioEngine';

export type LocalAssistantPreset = AssistantPresetItem;

export interface LocalSuggestResult {
  explanation: string;
  suggestedCode?: string;
  recommendedBpm?: number;
  presetTitle?: string;
}

export interface LocalEvaluateResult {
  score: number;
  summary: string;
  strengths: string[];
  suggestions: string[];
}

export const LOCAL_ASSISTANT_PRESETS: LocalAssistantPreset[] =
  mockAssistantPresets;

const INSTRUMENT_DESCRIPTIONS: Partial<Record<MelodyInstrument, string>> = {
  'electric-guitar': 'guitarra eléctrica (sawtooth con distorsión y reverb)',
  guitar: 'guitarra de cuerda pulsada (PluckSynth)',
  pluck: 'cuerda pulsada acústica (pluck)',
  piano: 'piano eléctrico cálido FM (piano)',
  rhodes: 'piano eléctrico Rhodes FM (rhodes)',
  pad: 'pad atmosférico con ataque/release largos y reverb',
  bell: 'timbre brillante FM tipo campana/xilófono (bell)',
};

function describeMelodyInstrument(
  instrument: MelodyInstrument,
  waveform: SynthWaveform,
): string {
  return INSTRUMENT_DESCRIPTIONS[instrument] ?? `sintetizador ${waveform}`;
}

export function explainCurrentCode(code: string, bpm: number): string {
  try {
    const parsed = parseCodeToPattern(code);

    if (parsed.usedFallback) {
      return `A ${bpm} BPM no se detectaron comandos específicos (kick, snare, hihat, oh, rim, shaker o notas), por lo que Tone.js reproducirá un beat base amigable. Prueba añadir sound("kick") o note("e2 g2 a2 b2").sound("guitar").`;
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
    if (parsed.hasOpenHat) parts.push('open hi-hat con decay largo (oh)');
    if (parsed.hasRim) parts.push('rimshot corto (rim)');
    if (parsed.hasShaker) parts.push('shaker filtrado (shaker)');
    if (parsed.notes.length > 0) {
      const instrumentLabel = describeMelodyInstrument(
        parsed.instrument,
        parsed.waveform,
      );
      parts.push(
        `${instrumentLabel} tocando ${parsed.notes.length} notas (${parsed.notes.slice(0, 6).join(', ')}${parsed.notes.length > 6 ? '...' : ''})`,
      );
    }

    return `Tu sesión actual a ${bpm} BPM combina: ${parts.join(', ')}. Puedes cambiar el timbre usando sine, triangle, sawtooth, square, guitar, pluck, electric-guitar, piano, rhodes, pad o bell.`;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'sintaxis inválida';
    return `Detecté un problema en el código actual (${message}). Revisa que las comillas y paréntesis estén correctamente cerrados antes de reproducir.`;
  }
}

export function suggestCodeLocally(
  query: string,
  currentCode: string,
  currentBpm: number,
): LocalSuggestResult {
  const normalized = query.toLowerCase();

  if (
    /(explic|analiz|que hace|qué hace|actual|código|codigo)/i.test(normalized)
  ) {
    return {
      explanation: explainCurrentCode(currentCode, currentBpm),
    };
  }

  if (/(rhodes|piano|teclad|ep|fender)/i.test(normalized)) {
    const preset = LOCAL_ASSISTANT_PRESETS[6];
    return {
      explanation:
        'Un piano eléctrico FM (.sound("piano") o .sound("rhodes")) combinado con open hi-hat ("oh") y "shaker" da un groove Lo-Fi muy orgánico.',
      suggestedCode: preset.code,
      recommendedBpm: preset.bpm,
      presetTitle: preset.title,
    };
  }

  if (/(el[eé]ctric|distorsi|rock|metal|punk)/i.test(normalized)) {
    const preset = LOCAL_ASSISTANT_PRESETS[5];
    return {
      explanation:
        'Para un riff rock con cuerpo, electric-guitar pasa un diente de sierra por Distortion y un toque de Reverb sin necesidad de samples externos.',
      suggestedCode: preset.code,
      recommendedBpm: preset.bpm,
      presetTitle: preset.title,
    };
  }

  if (/(guitarr|guitar|pluck|cuerda|ac[uú]stic|riff)/i.test(normalized)) {
    const preset = LOCAL_ASSISTANT_PRESETS[4];
    return {
      explanation:
        'Con .sound("guitar") o .sound("pluck") Tone.PluckSynth sintetiza cuerdas pulsadas realistas en registro grave/medio como e2 g2 a2 b2.',
      suggestedCode: preset.code,
      recommendedBpm: preset.bpm,
      presetTitle: preset.title,
    };
  }

  if (/(bell|campan|xil[oó]fono|marimba|glock|cristal)/i.test(normalized)) {
    return {
      explanation:
        'El timbre "bell" usa síntesis FM con armónicos brillantes ideal para melodías agudas tipo campana o xilófono junto a rimshot.',
      suggestedCode: `// Campanas brillantes con Rimshot y Shaker
stack(
  sound("rim"),
  sound("shaker"),
  note("C5 E5 G5 B5 A4 G4 E4 D4").sound("bell")
)`,
      recommendedBpm: 102,
      presetTitle: 'Melodía con Campana (Bell)',
    };
  }

  if (/(pad|atm[oó]sfer|nube|textura|drone)/i.test(normalized)) {
    return {
      explanation:
        'El timbre "pad" usa PolySynth con ataque lento, release largo y Reverb para crear acordes atmosféricos envolventes.',
      suggestedCode: `// Pad Atmosférico — Acordes largos con Reverb
stack(
  sound("oh"),
  sound("shaker"),
  note("C4 Eb4 G4 Bb4").sound("pad")
)`,
      recommendedBpm: 84,
      presetTitle: 'Pad Atmosférico',
    };
  }

  if (/(lofi|lo-fi|chill|suave|relaj|estudio)/i.test(normalized)) {
    const preset = LOCAL_ASSISTANT_PRESETS[0];
    return {
      explanation:
        'Para un vibe Lo-Fi funciona muy bien bajar el tempo alrededor de 85–95 BPM y usar piano/rhodes o sine con acordes menores suaves.',
      suggestedCode: preset.code,
      recommendedBpm: preset.bpm,
      presetTitle: preset.title,
    };
  }

  if (/(synth|80s|arp|arpegio|retro|neon|neón)/i.test(normalized)) {
    const preset = LOCAL_ASSISTANT_PRESETS[1];
    return {
      explanation:
        'El sonido Synthwave cobra vida con un oscilador sawtooth, hi-hats en semicorcheas (hh*16) y un tempo cercano a 118 BPM.',
      suggestedCode: preset.code,
      recommendedBpm: preset.bpm,
      presetTitle: preset.title,
    };
  }

  if (/(bajo|bass|minimal|techno|oscuro|club|house)/i.test(normalized)) {
    const preset = LOCAL_ASSISTANT_PRESETS[2];
    return {
      explanation:
        'Para un groove minimalista de club, una onda square en octavas graves (E2, B1) acompañada de kick constante crea mucha pegada.',
      suggestedCode: preset.code,
      recommendedBpm: preset.bpm,
      presetTitle: preset.title,
    };
  }

  if (/(ambient|espacial|lento|melod)/i.test(normalized)) {
    const preset = LOCAL_ASSISTANT_PRESETS[3];
    return {
      explanation:
        'Una onda triangle en registro medio (octava 4–5) a 82 BPM genera una atmósfera limpia y espaciosa.',
      suggestedCode: preset.code,
      recommendedBpm: preset.bpm,
      presetTitle: preset.title,
    };
  }

  const fallback = LOCAL_ASSISTANT_PRESETS[6];
  return {
    explanation:
      'Tip generativo: combina percusión (kick, snare, hihat, oh, rim, shaker) con notas entre E2 y C5 y timbres como guitar, electric-guitar, piano, rhodes, pad, bell, sine, triangle, sawtooth o square. Aquí tienes un patrón listo para probar:',
    suggestedCode: fallback.code,
    recommendedBpm: fallback.bpm,
    presetTitle: fallback.title,
  };
}

export function evaluateCodeLocally(
  code: string,
  bpm: number,
): LocalEvaluateResult {
  if (!code.trim()) {
    return {
      score: 20,
      summary: 'El editor está vacío. Escribe un patrón para poder evaluarlo.',
      strengths: [],
      suggestions: [
        'Comienza con sound("kick") o haz clic en un timbre de la mini-guía.',
      ],
    };
  }

  try {
    const parsed = parseCodeToPattern(code);

    if (parsed.usedFallback) {
      return {
        score: 40,
        summary: `Tu código es sintácticamente válido a ${bpm} BPM, pero no incluye comandos musicales explícitos (se reproducirá el beat base).`,
        strengths: ['Sintaxis limpia y sin errores de delimitadores.'],
        suggestions: [
          'Agrega capas rítmicas como sound("kick"), sound("rim"), sound("oh") o sound("shaker").',
          'Añade una melodía con note("c4 e4 g4 b4").sound("piano") o note("e2 g2 a2 b2").sound("guitar").',
        ],
      };
    }

    let score = 40;
    const strengths: string[] = [];
    const suggestions: string[] = [];

    if (parsed.hasKick) {
      score += 15;
      strengths.push('Base rítmica sólida con bombo (kick/bd).');
    } else {
      suggestions.push(
        'Incluye sound("kick") para dar pulso y peso en las frecuencias graves.',
      );
    }

    if (parsed.hasSnare) {
      score += 15;
      strengths.push('Contratiempo marcado con caja/clap (snare/cp).');
    }
    if (parsed.hasRim) {
      score += 12;
      strengths.push('Acento percusivo definido con rimshot (rim).');
    }
    if (!parsed.hasSnare && !parsed.hasRim) {
      suggestions.push(
        'Prueba añadir sound("snare") o sound("rim") para acentuar los contratiempos.',
      );
    }

    if (parsed.hasHihat) {
      score += parsed.hihatSubdivision === '16n' ? 15 : 10;
      strengths.push(
        parsed.hihatSubdivision === '16n'
          ? 'Hi-hats en semicorcheas (hh*16) con buen movimiento rítmico.'
          : 'Subdivisión constante de hi-hat.',
      );
    }
    if (parsed.hasOpenHat) {
      score += 10;
      strengths.push('Open hi-hat (oh) aportando aire y acentos largos.');
    }
    if (parsed.hasShaker) {
      score += 10;
      strengths.push('Shaker filtrado aportando textura orgánica.');
    }
    if (!parsed.hasHihat && !parsed.hasOpenHat && !parsed.hasShaker) {
      suggestions.push(
        'Agrega sound("hihat"), sound("oh") o sound("shaker") para aportar brillo y groove.',
      );
    }

    if (parsed.notes.length > 0) {
      score += parsed.notes.length >= 4 ? 15 : 10;
      strengths.push(
        `Línea melódica/armónica (${parsed.notes.length} notas) con timbre ${parsed.instrument}.`,
      );
      if (parsed.notes.length < 4) {
        suggestions.push(
          'Expande la secuencia a 4 u 8 notas para crear una frase más dinámica.',
        );
      }
    } else {
      suggestions.push(
        'Añade notas como note("e2 g2 a2 b2").sound("guitar") o note("c4 e4 g4 b4").sound("piano").',
      );
    }

    if (suggestions.length === 0) {
      suggestions.push(
        'Prueba combinar distintos timbres (guitar, electric-guitar, piano, pad, bell, oh, rim, shaker) o ajustar el BPM.',
      );
    }

    const cappedScore = Math.min(100, score);
    const summary =
      cappedScore >= 85
        ? `Excelente arreglo generativo a ${bpm} BPM con capas rítmicas y melódicas bien equilibradas.`
        : cappedScore >= 65
          ? `Buena estructura base a ${bpm} BPM; puedes enriquecerla añadiendo más variación.`
          : `Patrón inicial válido a ${bpm} BPM listo para sumar nuevas capas sonoras.`;

    return {
      score: cappedScore,
      summary,
      strengths,
      suggestions,
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'sintaxis inválida';
    return {
      score: 25,
      summary: `Se detectó un error de sintaxis en el código: ${message}`,
      strengths: [],
      suggestions: [
        'Verifica que todas las comillas, paréntesis y corchetes estén balanceados.',
        'Puedes restaurar el ejemplo base o insertar un preset desde el asistente.',
      ],
    };
  }
}
