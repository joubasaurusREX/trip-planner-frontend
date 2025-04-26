import React, { useState, useEffect } from 'react'; // Import useEffect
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
function TripDestinationsTab({ locations, onLocationDelete, onAddLocation, onLocationsReorder }) {
  const mapboxToken = process.env.REACT_APP_MAPBOX_TOKEN;

  return (
    <>
      <div className="trip-sidebar">
        <LocationsList
          locations={locations}
          onLocationDelete={onLocationDelete}
          onAddLocation={onAddLocation}
          onLocationsReorder={onLocationsReorder}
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

  // Get data and actions from the hook, but NOT setLocations
  const {
    loading: hookLoading,
    error: hookError,
    tripData,
    locations: initialLocations, // Get initial locations from hook
    handleTripFormChange,
    handleSaveTrip,
    handleAddLocation: hookHandleAddLocation,     // Rename hook functions slightly
    handleDeleteLocation: hookHandleDeleteLocation
  } = useTripEditor(tripId);

  // Manage locations state locally within EditTripPage
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(true); // Combine loading states
  const [error, setError] = useState(null);     // Combine error states

  // Effect to initialize local state when hook data loads/changes
  useEffect(() => {
    setLoading(hookLoading); // Update local loading based on hook
  }, [hookLoading]);

  useEffect(() => {
    setError(hookError); // Update local error based on hook
  }, [hookError]);

  useEffect(() => {
    // Set local locations state only once when initialLocations are loaded
    if (initialLocations && initialLocations.length > 0 && locations.length === 0) {
       setLocations(initialLocations);
    }
    // If initialLocations becomes empty after having data (e.g., error), reset local state
    else if (!hookLoading && initialLocations && initialLocations.length === 0 && locations.length > 0) {
       setLocations([]);
    }
    // Avoid resetting if initialLocations is just temporarily null/undefined during loading
  }, [initialLocations, locations.length, hookLoading]);

  console.log("EditTripPage rendering with locations:", locations); // Log 3

  // --- Local Handlers that update local state AND call hook actions ---

  const handleAddLocation = async (locationData) => {
    // Call the hook's add logic (which might save to DB)
    const result = await hookHandleAddLocation(locationData);
    // Update local state (optimistically or based on result)
    // Assuming hookHandleAddLocation doesn't update state itself now
    if (result) { // Check if hook action was successful if it returns status
       setLocations(current => [...current, locationData]); // Or use result if it returns the saved location with ID
    }
  };

  const handleDeleteLocation = async (locationToDelete) => {
    // Call the hook's delete logic
    const result = await hookHandleDeleteLocation(locationToDelete);
     // Update local state
    if (result) {
       setLocations(current => current.filter(loc => loc.location_id !== locationToDelete.location_id));
    }
  };

  // Handle locations reorder - This now uses the local setLocations
  const handleLocationsReorder = (reorderedLocations) => {
    console.log("handleLocationsReorder called with:", reorderedLocations); // Log 1
    setLocations(reorderedLocations); // <<<=== Use the local state setter
    console.log("Local setLocations called successfully."); // Log 2
    // Optionally: Mark trip as needing save if order matters in DB
  };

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

  // Use combined loading/error states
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

      <div className="tab-content-container">
        <div className={`tab-content ${activeTab === 'destinations' ? 'active' : ''}`}>
          <TripDestinationsTab
            locations={locations} // Pass local locations state
            onLocationDelete={handleDeleteLocation} // Pass local delete handler
            onAddLocation={handleAddLocation}     // Pass local add handler
            onLocationsReorder={handleLocationsReorder} // Pass local reorder handler
          />
        </div>

        {activeTab === 'details' && (
          <TripDetailsTab
            tripData={tripData}
            onChange={handleTripFormChange}
            onSubmit={handleSubmit}
            onCancel={() => navigate('/my-trips')}
          />
        )}
      </div>
    </div>
  );
}

export default EditTripPage;