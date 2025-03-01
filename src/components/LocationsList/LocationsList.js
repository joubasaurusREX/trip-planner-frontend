import React from 'react';
import './LocationsList.css';

function LocationsList({ locations, onLocationDelete }) {
  return (
    <div className="locations-list">
      <h3>Trip Locations</h3>
      {locations.map((location, index) => (
        <div key={location.location_id} className="location-item">
          <span>Location {index + 1}</span>
          <button
            onClick={() => onLocationDelete(location.location_id)}
            className="delete-button"
          >
            Delete
          </button>
        </div>
      ))}
    </div>
  );
}

export default LocationsList;