import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { PublicPage } from './pages/PublicPage';

const AdminPage = lazy(() => import('./pages/AdminPage'));

function AdminRouteFallback() {
  return (
    <div className="eog-atmosphere flex min-h-dvh items-center justify-center px-6">
      <p className="text-[14px] text-[#D8D2EE]">Loading admin console...</p>
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<PublicPage />} />
        <Route
          path="/admin"
          element={
            <Suspense fallback={<AdminRouteFallback />}>
              <AdminPage />
            </Suspense>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
