import React, { useState } from 'react';
import AddLocationModal from '../AddLocationModal/AddLocationModal';
import './LocationsList.css';

function LocationsList({ locations, onLocationDelete, onAddLocation }) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleAddLocation = (locationData) => {
    if (!locationData.coordinates || locationData.coordinates.length !== 2) {
      console.error('Invalid coordinates received:', locationData.coordinates);
      return;
    }
    
    // Ensure coordinates are in the correct format [longitude, latitude]
    const formattedLocation = {
      ...locationData,
      coordinates: [
        parseFloat(locationData.coordinates[0]), // longitude
        parseFloat(locationData.coordinates[1])  // latitude
      ]
    };

    if (typeof onAddLocation === 'function') {
      onAddLocation(formattedLocation);
    } else {
      console.error('onAddLocation is not a function', onAddLocation);
    }
    setIsModalOpen(false);
  };

  const handleDelete = (location) => {
    // Check if the location ID looks like a UUID
    const isValidUuid = typeof location.location_id === 'string' && 
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(location.location_id);
    
    // Pass the complete location object to the parent component
    // Let the parent component decide how to handle deletion
    if (onLocationDelete) {
      onLocationDelete(location, isValidUuid ? 'uuid' : 'temp');
    }
  };

  return (
    <div className="locations-list">
      <h3>Trip Locations</h3>
      {locations.map((location, index) => (
        <div key={location.location_id || index} className="location-item">
          <div className="location-info">
            <span className="location-address">{location.address || `Location ${index + 1}`}</span>
            {location.coordinates && (
              <span className="location-coordinates">
                ({location.coordinates[1]}, {location.coordinates[0]})
              </span>
            )}
          </div>
          <button
            onClick={() => handleDelete(location)}
            className="delete-button"
          >
            Delete
          </button>
        </div>
      ))}
      <button 
        onClick={() => setIsModalOpen(true)}
        className="add-location-button"
      >
        Add New Destination
      </button>

      <AddLocationModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleAddLocation}
      />
    </div>
  );
}

export default LocationsList;