import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MainLayout } from './components/layout';
import { CommunityView } from './features/community';
import { ProfileView } from './features/profile';
import { StudioView } from './features/studio';
import { TutorialsView } from './features/tutorials';

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<MainLayout />}>
          <Route index element={<Navigate to="/studio" replace />} />
          <Route path="studio" element={<StudioView />} />
          <Route path="tutorials" element={<TutorialsView />} />
          <Route path="community" element={<CommunityView />} />
          <Route path="profile" element={<ProfileView />} />
        </Route>
        <Route path="*" element={<Navigate to="/studio" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
