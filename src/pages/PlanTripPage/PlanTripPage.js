import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createTrip, shareTrip } from '../../services/tripService';
import TripForm from '../../components/TripForm/TripForm';
import SharedUsers from '../../components/SharedUsers/SharedUsers';
import TripMap from '../../components/Map/TripMap';
import './PlanTripPage.css';

function PlanTripPage() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    trip_name: '',  // lowercase
    start_date: '', // lowercase
    end_date: ''    // lowercase
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [sharedUsers, setSharedUsers] = useState([]);
  const [locations, setLocations] = useState([]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prevData => ({
      ...prevData,
      [name]: value
    }));
  };

  const handleAddUser = () => {
    const email = prompt('Enter email address to share with:');
    if (email && !sharedUsers.includes(email)) {
      setSharedUsers(prev => [...prev, email]);
    }
  };

  const handleRemoveUser = (emailToRemove) => {
    setSharedUsers(prev => prev.filter(email => email !== emailToRemove));
  };

  const handleLocationAdd = (newLocation) => {
    setLocations(prevLocations => [...prevLocations, {
      ...newLocation,
      location_id: Date.now() // temporary ID until saved to backend
    }]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const trip = await createTrip(formData);
      
      if (sharedUsers.length > 0) {
        await Promise.all(
          sharedUsers.map(email => shareTrip(trip.Trip_Id, email))
        );
      }
      
      navigate('/my-trips');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="plan-trip-page">
      <h1>Plan Your Trip</h1>
      <div className="trip-form-container">
        {error && <div className="error-message">{error}</div>}
        <form onSubmit={handleSubmit} className="trip-form">
          <TripForm 
            formData={formData}
            handleChange={handleChange}
            loading={loading}
          />
          
          <SharedUsers 
            sharedUsers={sharedUsers}
            onAddUser={handleAddUser}
            onRemoveUser={handleRemoveUser}
          />

          <button 
            type="submit" 
            className="submit-button"
            disabled={loading}
          >
            {loading ? 'Creating Trip...' : 'Create Trip'}
          </button>
        </form>
      </div>
      <TripMap 
        locations={locations}
        onLocationAdd={handleLocationAdd}
      />
    </div>
  );
}

export default PlanTripPage;