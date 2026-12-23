export {
  AUTH_TOKEN_STORAGE_KEY,
  ApiError,
  apiClient,
  clearAuthToken,
  getAuthToken,
  setAuthToken,
} from './apiClient';
export { audioEngine, parseCodeToPattern } from './audioEngine';
export type { AudioParseResult, SynthWaveform } from './audioEngine';
export {
  codevibeApi,
  createProject,
  deleteProject,
  getCurrentUser,
  getMockCurrentUserRole,
  getProjects,
  getTutorials,
  isUsingMocks,
  setMockCurrentUserRole,
  toggleProjectLike,
  updateProject,
} from './codevibeApi';
export type {
  CreateProjectPayload,
  UpdateProjectPayload,
} from './codevibeApi';
