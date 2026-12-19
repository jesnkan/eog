import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { PublicPage } from './pages/PublicPage';
import { SupportPage } from './pages/SupportPage';

const AdminPage = lazy(() => import('./pages/AdminPage'));
const PromoPage = lazy(() => import('./pages/PromoPage'));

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
        <Route path="/support" element={<SupportPage />} />
        <Route path="/give" element={<Navigate to="/support" replace />} />
        <Route
          path="/promo"
          element={
            <Suspense fallback={<AdminRouteFallback />}>
              <PromoPage />
            </Suspense>
          }
        />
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
