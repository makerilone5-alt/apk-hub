/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './hooks/useAuth';
import { ProtectedRoute } from './router/ProtectedRoute';
import { HomePage } from './pages/public/HomePage';
import { ApkDetailPage } from './pages/public/ApkDetailPage';
import { RequestApkPage } from './pages/public/RequestApkPage';
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminUploadApkPage } from './pages/admin/AdminUploadApkPage';
import { AdminEditApkPage } from './pages/admin/AdminEditApkPage';
import { AdminVersionHistoryPage } from './pages/admin/AdminVersionHistoryPage';
import { AdminRequestsPage } from './pages/admin/AdminRequestsPage';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage';
import { AdminDownloadsPage } from './pages/admin/AdminDownloadsPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<HomePage />} />
          <Route path="/apk/:id" element={<ApkDetailPage />} />
          <Route path="/request" element={<RequestApkPage />} />

          {/* Admin Routes */}
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute>
                <AdminDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/upload"
            element={
              <ProtectedRoute>
                <AdminUploadApkPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/apk/:id/edit"
            element={
              <ProtectedRoute>
                <AdminEditApkPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/apk/:id/versions"
            element={
              <ProtectedRoute>
                <AdminVersionHistoryPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/settings"
            element={
              <ProtectedRoute>
                <AdminSettingsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/requests"
            element={
              <ProtectedRoute>
                <AdminRequestsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/downloads"
            element={
              <ProtectedRoute>
                <AdminDownloadsPage />
              </ProtectedRoute>
            }
          />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
