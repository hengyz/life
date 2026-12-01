import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { AdminLayout } from './components/AdminLayout';
import { TripAdminLayout } from './components/TripAdminLayout';
import { isLoggedIn } from './lib/auth';
import { DogHome } from './routes/DogHome';
import { DogTimeline } from './routes/DogTimeline';
import { Home } from './routes/Home';
import { TimelineDetail } from './routes/TimelineDetail';
import { AdminDashboard } from './routes/admin/Dashboard';
import { AdminLogin } from './routes/admin/Login';
import { PetProfileEditor } from './routes/admin/PetProfileEditor';
import { TimelineManager } from './routes/admin/TimelineManager';
import { TimelineNodeEditor } from './routes/admin/TimelineNodeEditor';
import { TripDashboard } from './routes/admin/trip/TripDashboard';
import { TripEditor } from './routes/admin/trip/TripEditor';
import { TripExpensesManager } from './routes/admin/trip/TripExpensesManager';
import { TripStopsManager } from './routes/admin/trip/TripStopsManager';
import { TripExpenses } from './routes/trip/TripExpenses';
import { TripHome } from './routes/trip/TripHome';
import { TripList } from './routes/trip/TripList';
import { TripStops } from './routes/trip/TripStops';

function RequireAuth({ children }: { children: React.ReactNode }) {
  if (!isLoggedIn()) {
    return <Navigate to="/admin" replace />;
  }
  return <>{children}</>;
}

function AdminIndex() {
  if (isLoggedIn()) {
    return <Navigate to="/admin/dashboard" replace />;
  }
  return <AdminLogin />;
}

function LegacyAdminRedirect() {
  const { pathname, search, hash } = useLocation();
  return (
    <Navigate
      to={`${pathname.replace(/^\/gy-admin/, '/admin')}${search}${hash}`}
      replace
    />
  );
}

export function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/dog" element={<DogHome />} />
      <Route path="/dog/timeline" element={<DogTimeline />} />
      <Route path="/dog/timeline/:id" element={<TimelineDetail />} />

      <Route path="/trip" element={<TripList />} />
      <Route path="/trip/:id" element={<TripHome />} />
      <Route path="/trip/:id/stops" element={<TripStops />} />
      <Route path="/trip/:id/expenses" element={<TripExpenses />} />

      <Route path="/admin" element={<Outlet />}>
        <Route index element={<AdminIndex />} />
        <Route
          element={
            <RequireAuth>
              <AdminLayout />
            </RequireAuth>
          }
        >
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="pet" element={<PetProfileEditor />} />
          <Route path="timeline" element={<TimelineManager />} />
          <Route path="timeline/:id" element={<TimelineNodeEditor />} />
          <Route path="trip" element={<Outlet />}>
            <Route index element={<TripDashboard />} />
            <Route path="new" element={<TripEditor />} />
            <Route path=":id" element={<TripAdminLayout />}>
              <Route index element={<TripEditor />} />
              <Route path="stops" element={<TripStopsManager />} />
              <Route path="expenses" element={<TripExpensesManager />} />
            </Route>
          </Route>
        </Route>
      </Route>

      <Route path="/gy-admin/*" element={<LegacyAdminRedirect />} />
    </Routes>
  );
}
