import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';
import { MainLayout } from './components/layout';
import { mockGuestUser } from './data/mockData';
import { AdminView } from './features/admin';
import { CommunityView } from './features/community';
import { ProfileView } from './features/profile';
import { StudioView } from './features/studio';
import { TutorialsView } from './features/tutorials';
import {
  ApiError,
  clearAuthToken,
  codevibeApi,
  getAuthToken,
  isUsingMocks,
} from './services';
import { useAppStore } from './store/useAppStore';

export function App() {
  const setCurrentUser = useAppStore((state) => state.setCurrentUser);
  const setAuthReady = useAppStore((state) => state.setAuthReady);

  useEffect(() => {
    if (isUsingMocks()) return;

    const token = getAuthToken();
    if (!token) return;

    let isCancelled = false;
    void (async () => {
      try {
        const user = await codevibeApi.getCurrentUser();
        if (!isCancelled) {
          setCurrentUser(user);
          setAuthReady(true);
        }
      } catch (error) {
        if (!isCancelled) {
          if (
            error instanceof ApiError &&
            (error.status === 401 || error.status === 403)
          ) {
            clearAuthToken();
          }
          setCurrentUser({ ...mockGuestUser, badges: [] });
          setAuthReady(true);
        }
      }
    })();

    return () => {
      isCancelled = true;
    };
  }, [setAuthReady, setCurrentUser]);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<MainLayout />}>
          <Route index element={<Navigate to="/studio" replace />} />
          <Route path="studio" element={<StudioView />} />
          <Route path="tutorials" element={<TutorialsView />} />
          <Route path="community" element={<CommunityView />} />
          <Route
            path="profile"
            element={
              <ProtectedRoute allowedRoles={['user', 'admin']}>
                <ProfileView />
              </ProtectedRoute>
            }
          />
          <Route
            path="admin"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminView />
              </ProtectedRoute>
            }
          />
        </Route>
        <Route path="*" element={<Navigate to="/studio" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
