import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ScrollToTop } from './components/ScrollToTop';
import { SiteLayout } from './components/SiteLayout';
import { SiteContentProvider } from './context/SiteContentContext';
import { TwitchLiveProvider } from './hooks/useTwitchLive';
import { HomePage } from './features/home/HomePage';
import { GalleryPage } from './features/gallery/GalleryPage';
import { SocialsPage } from './features/socials/SocialsPage';
import { DonatePage } from './features/donate/DonatePage';
import { StreamPage } from './features/stream/StreamPage';
import { AnalyticsPage } from './features/analytics/AnalyticsPage';

// Админка грузится отдельным чанком — посетителям публичных страниц она не нужна.
const AdminPage = lazy(() =>
  import('./features/admin/AdminPage').then((module) => ({ default: module.AdminPage })),
);

function AdminFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center text-mist">
      Загрузка админ-панели…
    </div>
  );
}

export default function App() {
  return (
    <SiteContentProvider>
      <TwitchLiveProvider>
        <BrowserRouter>
          <ScrollToTop />
          <Routes>
            <Route element={<SiteLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/gallery" element={<GalleryPage />} />
              <Route path="/socials" element={<SocialsPage />} />
              <Route path="/donate" element={<DonatePage />} />
              <Route path="/stream" element={<StreamPage />} />
              <Route path="/analytics" element={<AnalyticsPage />} />
            </Route>

            <Route
              path="/admin"
              element={
                <Suspense fallback={<AdminFallback />}>
                  <AdminPage />
                </Suspense>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </TwitchLiveProvider>
    </SiteContentProvider>
  );
}
