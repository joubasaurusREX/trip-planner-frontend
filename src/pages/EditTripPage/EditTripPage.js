import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTripEditor } from '../../hooks/useTripEditor';
import TripMap from '../../components/Map/TripMap';
import LocationsList from '../../components/LocationsList/LocationsList';
import TripForm from '../../components/TripForm/TripForm';
import './EditTripPage.css';

// Trip Header component
function TripHeader({ tripName, startDate, endDate, onBackClick }) {
  return (
    <div className="trip-header">
      <div className="trip-info">
        <h2>{tripName}</h2>
        <span>•</span>
        <span>{new Date(startDate).toLocaleDateString()}</span>
        <span>-</span>
        <span>{new Date(endDate).toLocaleDateString()}</span>
      </div>
      <button onClick={onBackClick} className="back-button">
        Back to Trips
      </button>
    </div>
  );
}

// Tab navigation component
function TabNavigation({ activeTab, onTabChange }) {
  return (
    <div className="tabs">
      <button 
        className={`tab ${activeTab === 'destinations' ? 'active' : ''}`}
        onClick={() => onTabChange('destinations')}
      >
        Destinations
      </button>
      <button 
        className={`tab ${activeTab === 'details' ? 'active' : ''}`}
        onClick={() => onTabChange('details')}
      >
        Trip Details
      </button>
    </div>
  );
}

// Trip Destinations Tab
function TripDestinationsTab({ locations, onLocationDelete, onAddLocation }) {
  const mapboxToken = process.env.REACT_APP_MAPBOX_TOKEN;

  console.log("Rendering TripDestinationsTab with locations:", locations);
  
  return (
    <>
      <div className="trip-sidebar">
        <LocationsList
          locations={locations}
          onLocationDelete={onLocationDelete}
          onAddLocation={onAddLocation}
        />
      </div>
      <div className="map-container"> {/* Ensure container has height */}
        <TripMap locations={locations} mapboxAccessToken={mapboxToken} />
      </div>
    </>
  );
}

// Trip Details Tab
function TripDetailsTab({ tripData, onChange, onSubmit, onCancel }) {
  return (
    <TripForm
      tripData={tripData}
      onChange={onChange}
      onSubmit={onSubmit}
      onCancel={onCancel}
    />
  );
}

// Main EditTripPage component
function EditTripPage() {
  const { tripId } = useParams();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('destinations');
  
  const {
    loading,
    error,
    tripData,
    locations,
    handleTripFormChange,
    handleSaveTrip,
    handleAddLocation,
    handleDeleteLocation
  } = useTripEditor(tripId);

  // Handle trip form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    const success = await handleSaveTrip();
    if (success) {
      navigate('/my-trips');
    }
  };

  // Handle location deletion with confirmation
  const handleLocationDelete = (location) => {
    const confirmDelete = window.confirm(
      `Are you sure you want to remove ${location.address || location.place_name || 'this location'}?`
    );
    
    if (confirmDelete) {
      handleDeleteLocation(location).catch(err => {
        alert('Failed to delete location: ' + err.message);
      });
    }
  };

  if (loading) return <div className="loading-container">Loading trip details...</div>;
  if (error) return <div className="error-container">Error: {error}</div>;

  return (
    <div className="edit-trip-page">
      <TripHeader 
        tripName={tripData.trip_name}
        startDate={tripData.start_date}
        endDate={tripData.end_date}
        onBackClick={() => navigate('/my-trips')}
      />

      <TabNavigation 
        activeTab={activeTab} 
        onTabChange={setActiveTab} 
      />

      {activeTab === 'destinations' && (
        <TripDestinationsTab
          locations={locations}
          onLocationDelete={handleLocationDelete}
          onAddLocation={handleAddLocation}
        />
      )}

      {activeTab === 'details' && (
        <TripDetailsTab
          tripData={tripData}
          onChange={handleTripFormChange}
          onSubmit={handleSubmit}
          onCancel={() => navigate('/my-trips')}
        />
      )}
    </div>
  );
}

export default EditTripPage;