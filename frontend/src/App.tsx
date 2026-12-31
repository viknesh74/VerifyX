import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthProvider } from './hooks/useAuth';
import { DashboardLayout } from './layouts/DashboardLayout';
import { AudioAnalysisPage } from './pages/AudioAnalysisPage';
import { DocumentAnalysisPage } from './pages/DocumentAnalysisPage';
import { HistoryPage } from './pages/HistoryPage';
import { ImageAnalysisPage } from './pages/ImageAnalysisPage';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { NewAnalysisPage } from './pages/NewAnalysisPage';
import { OverviewPage } from './pages/OverviewPage';
import { RegisterPage } from './pages/RegisterPage';
import { ReportDetailPage } from './pages/ReportDetailPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';
import { VideoAnalysisPage } from './pages/VideoAnalysisPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<DashboardLayout />}>
              <Route index element={<OverviewPage />} />
              <Route path="analyze" element={<NewAnalysisPage />} />
              <Route path="image" element={<ImageAnalysisPage />} />
              <Route path="video" element={<VideoAnalysisPage />} />
              <Route path="audio" element={<AudioAnalysisPage />} />
              <Route path="document" element={<DocumentAnalysisPage />} />
              <Route path="history" element={<HistoryPage />} />
              <Route path="reports" element={<ReportsPage />} />
              <Route path="report/:id" element={<ReportDetailPage />} />
              <Route path="settings" element={<SettingsPage />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
