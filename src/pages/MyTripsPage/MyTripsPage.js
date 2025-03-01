import React, { useState, useEffect } from 'react';
import { getUserTrips } from '../../services/tripService';
import { supabase } from '../../services/supabaseClient';
import { useNavigate, Link } from 'react-router-dom';
import './MyTripsPage.css';

function MyTripsPage() {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchTrips = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) {
          navigate('/login');
          return;
        }
        
        const userTrips = await getUserTrips();
        console.log('Fetched trips:', userTrips); // Debug: log trips to see structure
        setTrips(userTrips);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchTrips();

    // Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        setTrips([]);
        navigate('/login');
      }
    });

    // Cleanup subscription on component unmount
    return () => {
      subscription?.unsubscribe();
    };
  }, [navigate]);

  const handleEditTrip = (tripId) => {
    navigate(`/edit-trip/${tripId}`);
  };

  if (loading) return <div>Loading trips...</div>;
  if (error) return <div>Error: {error}</div>;

  return (
    <div className="my-trips-page">
      <div className="page-header">
        <h1>My Trips</h1>
        <Link to="/plan-trip" className="create-trip-button">
          Create New Trip
        </Link>
      </div>
      
      {trips.length === 0 ? (
        <div className="empty-state">
          <p>No trips found. Start planning your next adventure!</p>
          <Link to="/plan-trip" className="create-trip-button">
            Plan Your First Trip
          </Link>
        </div>
      ) : (
        <div className="trips-grid">
          {trips.map((trip) => (
            <div key={trip.trip_id} className="trip-card">
              <h3>{trip.trip_name}</h3>
              <p className="trip-dates">
                {new Date(trip.start_date).toLocaleDateString()} - 
                {new Date(trip.end_date).toLocaleDateString()}
              </p>
              <div className="trip-actions">
                <button 
                  onClick={() => handleEditTrip(trip.trip_id)}
                  className="edit-trip-button"
                >
                  Edit Trip
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default MyTripsPage;