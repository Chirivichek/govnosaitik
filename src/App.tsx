import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { SiteContentProvider } from './context/SiteContentContext';
import { HomePage } from './pages/HomePage';

// Админка грузится отдельным чанком — посетителям главной она не нужна.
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
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomePage />} />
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
    </SiteContentProvider>
  );
}
