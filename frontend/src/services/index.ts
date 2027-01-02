export {
  AUTH_TOKEN_STORAGE_KEY,
  ApiError,
  apiClient,
  clearAuthToken,
  getAuthToken,
  setAuthToken,
} from './apiClient';
export {
  evaluateCodeLocally,
  explainCurrentCode,
  suggestCodeLocally,
} from './assistantFallback';
export type {
  LocalAssistantPreset,
  LocalEvaluateResult,
  LocalSuggestResult,
} from './assistantFallback';
export { audioEngine, parseCodeToPattern } from './audioEngine';
export type {
  ActiveNoteEvent,
  AudioEngineMode,
  AudioParseResult,
  DarkwaveInstrument,
  ExtendedInstrument,
  GuitarInstrument,
  MelodyInstrument,
  MelodyLayer,
  NoteListener,
  SampleInstrumentKey,
  SampleInstrumentStatus,
  SampleLoadState,
  SamplesStatusReport,
  SynthWaveform,
  VocalInstrument,
} from './audioEngine';
export {
  codevibeApi,
  createProject,
  deleteProject,
  evaluateCode,
  getCurrentUser,
  getMockCurrentUserRole,
  getProjects,
  getTutorials,
  isUsingMocks,
  login,
  logout,
  register,
  setMockCurrentUserRole,
  suggestCode,
  toggleProjectLike,
  updateProject,
} from './codevibeApi';
export type {
  AssistantEvaluatePayload,
  AssistantEvaluateResponse,
  AssistantSuggestPayload,
  AssistantSuggestResponse,
  AuthResponse,
  CodeJam,
  CreateProjectPayload,
  LoginPayload,
  RankingEntry,
  RegisterPayload,
  UpdateProjectPayload,
} from './codevibeApi';
