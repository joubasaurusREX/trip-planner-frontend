import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createTrip, shareTrip } from '../../services/tripService';
import TripForm from '../../components/TripForm/TripForm';
import SharedUsers from '../../components/SharedUsers/SharedUsers';
import TripMap from '../../components/Map/TripMap';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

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
          sharedUsers.map(email => shareTrip(trip.trip_id, email))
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
    <div className="max-w-2xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-bold mb-8 text-center">Plan Your Trip</h1>
      <Card>
        <CardHeader>
          <CardTitle>Trip Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {error && (
            <div className="bg-destructive/10 text-destructive text-sm px-4 py-3 rounded-lg">
              {error}
            </div>
          )}
          <TripForm
            tripData={formData}
            onChange={handleChange}
            onSubmit={handleSubmit}
            onCancel={() => navigate('/')}
            submitLabel={loading ? 'Creating Trip…' : 'Create Trip'}
          />
          <SharedUsers
            sharedUsers={sharedUsers}
            onAddUser={handleAddUser}
            onRemoveUser={handleRemoveUser}
          />
        </CardContent>
      </Card>
    </div>
  );
}

export default PlanTripPage;