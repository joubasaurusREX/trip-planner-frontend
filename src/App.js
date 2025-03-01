import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import HomePage from './pages/HomePage/HomePage';
import ExplorePage from './pages/ExplorePage/ExplorePage';
import PlanTripPage from './pages/PlanTripPage/PlanTripPage';
import MyTripsPage from './pages/MyTripsPage/MyTripsPage';
import ProfilePage from './pages/ProfilePage/ProfilePage';
import LoginPage from './pages/LoginPage/LoginPage';
import SignupPage from './pages/SignupPage/SignupPage';
import EditTripPage from './pages/EditTripPage/EditTripPage';
import './App.css';

function App() {
  return (
    <Router>
      <div className="App">
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="*" element={
            <>
              <Navbar />
              <main className={`main-content ${window.location.pathname.includes('/edit-trip/') ? 'edit-trip-main' : ''}`}>
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/explore" element={<ExplorePage />} />
                  <Route path="/plan" element={<PlanTripPage />} />
                  <Route path="/my-trips" element={<MyTripsPage />} />
                  <Route path="/profile" element={<ProfilePage />} />
                  <Route path="/plan-trip" element={<PlanTripPage />} />
                  <Route path="/edit-trip/:tripId" element={<EditTripPage />} />
                </Routes>
              </main>
              <Footer />
            </>
          } />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
