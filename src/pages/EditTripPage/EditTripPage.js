import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../../services/supabaseClient';
import TripMap from '../../components/Map/TripMap';
import LocationsList from '../../components/LocationsList/LocationsList';
import TripForm from '../../components/TripForm/TripForm';
import './EditTripPage.css';

function EditTripPage() {
  const { tripId } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [tripData, setTripData] = useState({
    trip_name: '',
    start_date: '',
    end_date: ''
  });
  const [locations, setLocations] = useState([]);
  const [activeTab, setActiveTab] = useState('destinations');

  useEffect(() => {
    const fetchTripAndLocations = async () => {
      try {
        // Fetch trip details
        const { data: tripData, error: tripError } = await supabase
          .from('trips')
          .select('*')
          .eq('trip_id', tripId)
          .single();

        if (tripError) throw tripError;
        if (!tripData) throw new Error('Trip not found');

        setTripData({
          trip_name: tripData.trip_name,
          start_date: tripData.start_date,
          end_date: tripData.end_date
        });

        // Fetch locations
        const { data: locationData, error: locationError } = await supabase
          .from('locations')
          .select('*')
          .eq('trip_id', tripId)
          .order('order_index');

        if (locationError) throw locationError;
        setLocations(locationData || []);

      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchTripAndLocations();
  }, [tripId]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setTripData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    try {
      const { error } = await supabase
        .from('trips')
        .update({
          trip_name: tripData.trip_name,
          start_date: tripData.start_date,
          end_date: tripData.end_date,
          updated_at: new Date().toISOString()
        })
        .eq('trip_id', tripId);

      if (error) throw error;
      navigate('/my-trips');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAddLocation = async (latlng) => {
    try {
      const newLocation = {
        trip_id: tripId,
        location_name: 'New Location',
        latitude: latlng.lat,
        longitude: latlng.lng,
        order_index: locations.length
      };

      const { data, error } = await supabase
        .from('locations')
        .insert([newLocation])
        .select()
        .single();

      if (error) throw error;
      setLocations([...locations, data]);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleLocationDelete = async (locationId) => {
    try {
      const { error } = await supabase
        .from('locations')
        .delete()
        .eq('location_id', locationId);

      if (error) throw error;
      setLocations(prev => prev.filter(loc => loc.location_id !== locationId));
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <div>Loading trip details...</div>;
  if (error) return <div>Error: {error}</div>;

  return (
    <div className="edit-trip-page">
      <div className="trip-header">
        <div className="trip-info">
          <h2>{tripData.trip_name}</h2>
          <span>•</span>
          <span>{new Date(tripData.start_date).toLocaleDateString()}</span>
          <span>-</span>
          <span>{new Date(tripData.end_date).toLocaleDateString()}</span>
        </div>
        <button onClick={() => navigate('/my-trips')} className="back-button">
          Back to Trips
        </button>
      </div>

      <div className="tabs">
        <button 
          className={`tab ${activeTab === 'destinations' ? 'active' : ''}`}
          onClick={() => setActiveTab('destinations')}
        >
          Destinations
        </button>
        <button 
          className={`tab ${activeTab === 'details' ? 'active' : ''}`}
          onClick={() => setActiveTab('details')}
        >
          Trip Details
        </button>
      </div>

      {activeTab === 'destinations' && (
        <>
          <div className="trip-sidebar">
            <LocationsList
              locations={locations}
              onLocationDelete={handleLocationDelete}
            />
          </div>
          <div className="map-container">
            <TripMap
              locations={locations}
              onLocationAdd={handleAddLocation}
            />
          </div>
        </>
      )}

      {activeTab === 'details' && (
        <TripForm
          tripData={tripData}
          onChange={handleChange}
          onSubmit={handleSubmit}
          onCancel={() => navigate('/my-trips')}
        />
      )}
    </div>
  );
}

export default EditTripPage;