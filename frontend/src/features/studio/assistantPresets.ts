import {
  LOCAL_ASSISTANT_PRESETS,
  explainCurrentCode,
  suggestCodeLocally,
  type LocalAssistantPreset,
} from '../../services/assistantFallback';

export type AssistantPreset = LocalAssistantPreset;

export interface AssistantReply {
  explanation: string;
  recommendedPreset?: AssistantPreset;
}

export const ASSISTANT_PRESETS: AssistantPreset[] = LOCAL_ASSISTANT_PRESETS;

export { explainCurrentCode };

export function generateAssistantReply(
  query: string,
  currentCode: string,
  currentBpm: number,
): AssistantReply {
  const result = suggestCodeLocally(query, currentCode, currentBpm);
  const matchingPreset = result.presetTitle
    ? ASSISTANT_PRESETS.find((item) => item.title === result.presetTitle)
    : undefined;

  return {
    explanation: result.explanation,
    recommendedPreset: matchingPreset,
  };
}
