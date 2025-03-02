import React, { useState } from 'react';
import AddLocationModal from '../AddLocationModal/AddLocationModal';
import './LocationsList.css';

function LocationsList({ locations, onLocationDelete, onAddLocation }) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleAddLocation = (locationData) => {
    // Make sure we're correctly handling the location data
    if (typeof onAddLocation === 'function') {
      onAddLocation(locationData);
    } else {
      console.error('onAddLocation is not a function', onAddLocation);
    }
    setIsModalOpen(false);
  };

  return (
    <div className="locations-list">
      <h3>Trip Locations</h3>
      {locations.map((location, index) => (
        <div key={location.location_id || index} className="location-item">
          <span>Location {index + 1}</span>
          <button
            onClick={() => onLocationDelete(location.location_id)}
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