import React, { useState } from 'react';
import AddLocationModal from '../AddLocationModal/AddLocationModal';
import './LocationsList.css';

function LocationsList({ locations, onLocationDelete, onAddLocation }) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  console.log("LocationsList received locations:", locations);

  const handleAddLocation = (locationData) => {
    onAddLocation(locationData);
    setIsModalOpen(false);
  };

  const handleDelete = (location) => {
    const confirm = window.confirm(`Are you sure you want to remove ${location.address || location.place_name || 'this location'}?`);
    if (confirm) {
      onLocationDelete(location);
    }
  };

  return (
    <div className="locations-list-container">
      <div className="locations-header">
        <h3>Destinations</h3>
        <button 
          className="add-location-button"
          onClick={() => setIsModalOpen(true)}
        >
          Add Location
        </button>
      </div>

      {locations && locations.length > 0 ? (
        <ul className="locations-list">
          {locations.map((location, index) => (
            <li key={location.location_id || `location-${index}`} className="location-item">
              <div className="location-info">
                <span className="location-number">{index + 1}</span>
                <div className="location-details">
                  <h4>{location.address || location.place_name || 'Unnamed Location'}</h4>
                </div>
              </div>
              <button 
                className="delete-button"
                onClick={() => handleDelete(location)}
                title="Remove location"
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="no-locations">
          <p>No destinations added yet.</p>
          <p>Click "Add Location" to start building your trip.</p>
        </div>
      )}

      <AddLocationModal 
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onAddLocation={handleAddLocation}
      />
    </div>
  );
}

export default LocationsList;