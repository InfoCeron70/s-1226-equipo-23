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
  'dm-bass': 'bajo analógico darkwave resonante (dm-bass)',
  'dm-lead': 'lead synth-pop 80s con Chorus y Delay (dm-lead)',
  'dm-strings': 'cuerdas/pad darkwave con Reverb (dm-strings)',
  'dm-brass': 'metales synth-pop con filtro envolvente rápido (dm-brass)',
  choir: 'coro sintético con filtros de formantes y reverb (choir)',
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
      return `A ${bpm} BPM no se detectaron comandos específicos (kick, snare, dm-snare, hihat, oh, rim, shaker, speak o notas), por lo que Tone.js reproducirá un beat base amigable. Prueba añadir sound("kick"), note("c3 e3 g3").sound("choir") o speak("welcome to code vibe").`;
    }

    const parts: string[] = [];
    if (parsed.hasKick) parts.push('bombo (kick/bd)');
    if (parsed.hasSnare) parts.push('caja/palmada (snare/cp)');
    if (parsed.hasDmSnare) {
      parts.push('caja industrial con reverb corta (dm-snare)');
    }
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
    for (const layer of parsed.melodyLayers) {
      const instrumentLabel = describeMelodyInstrument(
        layer.instrument,
        layer.waveform,
      );
      parts.push(
        `${instrumentLabel} tocando ${layer.notes.length} notas (${layer.notes.slice(0, 6).join(', ')}${layer.notes.length > 6 ? '...' : ''})`,
      );
    }
    if (parsed.speechPhrases.length > 0) {
      parts.push(
        `voz sintetizada Web Speech API (${parsed.speechPhrases.map((phrase) => `"${phrase}"`).join(', ')})`,
      );
    }

    return `Tu sesión actual a ${bpm} BPM combina: ${parts.join(', ')}. Puedes usar sine, triangle, sawtooth, square, guitar, piano, pad, bell, dm-bass, dm-lead, dm-strings, dm-brass, choir o speak("...").`;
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

  if (/(voz|vocal|choir|coro|speak|habl|locu|intro)/i.test(normalized)) {
    const preset = LOCAL_ASSISTANT_PRESETS[8];
    return {
      explanation:
        'Para texturas vocales sin micrófono ni archivos externos, "choir" moldea formantes tipo coro con Reverb y speak("...") dispara locuciones sincronizadas cada 2 ciclos con Web Speech API.',
      suggestedCode: preset.code,
      recommendedBpm: preset.bpm,
      presetTitle: preset.title,
    };
  }

  if (/(dm[-_\s]?brass|brass|metal|metales)/i.test(normalized)) {
    return {
      explanation:
        'El timbre dm-brass usa un PolySynth sawtooth con envolvente de filtro rápida para acordes o riffs potentes estilo años 80.',
      suggestedCode: `// Metales Synth-Pop con dm-brass y dm-snare
stack(
  sound("kick"),
  sound("dm-snare"),
  sound("hh*8"),
  note("e4 g4 b4 d5").sound("dm-brass")
)`,
      recommendedBpm: 114,
      presetTitle: 'Metales Synth-Pop (dm-brass)',
    };
  }

  if (
    /(darkwave|synth[-\s]?pop|depeche|dm[-_\s]?(bass|lead|strings?|snare)|industrial)/i.test(
      normalized,
    )
  ) {
    const preset = LOCAL_ASSISTANT_PRESETS[7];
    return {
      explanation:
        'El paquete Synth-Pop Darkwave combina bajo pulsante resonante (dm-bass), lead con Chorus y Delay (dm-lead), cuerdas oscuras con Reverb (dm-strings) y caja industrial (dm-snare).',
      suggestedCode: preset.code,
      recommendedBpm: preset.bpm,
      presetTitle: preset.title,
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

  const fallback = LOCAL_ASSISTANT_PRESETS[8];
  return {
    explanation:
      'Tip generativo: combina percusión (kick, snare, dm-snare, oh, rim, shaker) con timbres como dm-bass, dm-lead, dm-strings, choir, speak("...") o guitar/piano. Aquí tienes un patrón vocal synth listo para probar:',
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
          'Agrega capas rítmicas como sound("kick"), sound("dm-snare"), sound("rim") o sound("shaker").',
          'Añade una línea melódica con note("e2 e2 g2 a2").sound("dm-bass") o note("c4 e4 g4 b4").sound("piano").',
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
    if (parsed.hasDmSnare) {
      score += 15;
      strengths.push('Caja industrial contundente con reverb corta (dm-snare).');
    }
    if (parsed.hasRim) {
      score += 12;
      strengths.push('Acento percusivo definido con rimshot (rim).');
    }
    if (!parsed.hasSnare && !parsed.hasDmSnare && !parsed.hasRim) {
      suggestions.push(
        'Prueba añadir sound("snare"), sound("dm-snare") o sound("rim") para acentuar los contratiempos.',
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

    if (parsed.melodyLayers.length > 0) {
      const totalNotes = parsed.melodyLayers.reduce(
        (sum, layer) => sum + layer.notes.length,
        0,
      );
      const layerNames = parsed.melodyLayers
        .map((layer) => layer.instrument)
        .join(', ');
      score += totalNotes >= 4 ? 15 : 10;
      if (parsed.melodyLayers.length > 1) {
        score += 10;
      }
      strengths.push(
        `Arreglo melódico en ${parsed.melodyLayers.length} capa(s) (${layerNames}) con ${totalNotes} notas.`,
      );
      if (totalNotes < 4) {
        suggestions.push(
          'Expande la secuencia a 4 u 8 notas para crear una frase más dinámica.',
        );
      }
    } else {
      suggestions.push(
        'Añade notas como note("e2 e2 g2 a2").sound("dm-bass") o note("c3 e3 g3").sound("choir").',
      );
    }

    if (parsed.speechPhrases.length > 0) {
      score += 10;
      strengths.push(
        `Capa vocal sintetizada con speak(${parsed.speechPhrases.map((p) => `"${p}"`).join(', ')}).`,
      );
    }

    if (suggestions.length === 0) {
      suggestions.push(
        'Prueba combinar distintos timbres (choir, speak("..."), dm-bass, dm-lead, dm-strings, guitar, piano, pad, bell) o ajustar el BPM.',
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
