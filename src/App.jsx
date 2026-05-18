import React from 'react';
import { BrowserRouter, Routes, Route, Outlet, useLocation } from 'react-router-dom';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import Navbar from './components/Navbar';
import Footer from './components/Footer/Footer';
import HomePage from './pages/HomePage/HomePage';
import ExplorePage from './pages/ExplorePage/ExplorePage';
import PlanTripPage from './pages/PlanTripPage/PlanTripPage';
import MyTripsPage from './pages/MyTripsPage/MyTripsPage';
import ProfilePage from './pages/ProfilePage/ProfilePage';
import LoginPage from './pages/LoginPage/LoginPage';
import SignupPage from './pages/SignupPage/SignupPage';
import EditTripPage from './pages/EditTripPage/EditTripPage';
import AuthCallback from './components/AuthCallback/AuthCallback';
import { MapProvider } from './contexts/MapContext';
import { AuthProvider } from './contexts/AuthContext';
import { authService } from './services/authService';

function AppLayout() {
  const { pathname } = useLocation();
  const isEditTripPage = pathname.includes('/edit-trip/');

  return (
    <div className={`flex flex-col ${isEditTripPage ? 'h-screen overflow-hidden' : 'min-h-screen'}`}>
      <Navbar />
      <main className={`flex-1 ${isEditTripPage ? 'flex flex-col overflow-hidden' : ''}`}>
        <Outlet />
      </main>
      {!isEditTripPage && <Footer />}
    </div>
  );
}

function App() {
  return (
    <AuthProvider authService={authService}>
      <MapProvider>
        <BrowserRouter>
          <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/signup" element={<SignupPage />} />
              <Route path="/auth/callback" element={<AuthCallback />} />
              <Route element={<AppLayout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/explore" element={<ExplorePage />} />
                <Route path="/plan" element={<PlanTripPage />} />
                <Route path="/my-trips" element={<MyTripsPage />} />
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="/plan-trip" element={<PlanTripPage />} />
                <Route path="/edit-trip/:tripId" element={<EditTripPage />} />
                <Route path="*" element={<HomePage />} />
              </Route>
            </Routes>
            <Analytics />
            <SpeedInsights />
        </BrowserRouter>
      </MapProvider>
    </AuthProvider>
  );
}

export default App;
