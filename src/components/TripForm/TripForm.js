import React from 'react';
import './TripForm.css';

function TripForm({ tripData, onChange, onSubmit, onCancel }) {
  return (
    <form onSubmit={onSubmit} className="edit-trip-form">
      <div className="form-group">
        <label htmlFor="trip_name">Trip Name</label>
        <input
          type="text"
          id="trip_name"
          name="trip_name"
          value={tripData.trip_name}
          onChange={onChange}
          required
        />
      </div>

      <div className="form-group">
        <label htmlFor="start_date">Start Date</label>
        <input
          type="date"
          id="start_date"
          name="start_date"
          value={tripData.start_date}
          onChange={onChange}
          required
        />
      </div>

      <div className="form-group">
        <label htmlFor="end_date">End Date</label>
        <input
          type="date"
          id="end_date"
          name="end_date"
          value={tripData.end_date}
          onChange={onChange}
          required
        />
      </div>

      <div className="form-actions">
        <button type="button" onClick={onCancel} className="cancel-button">
          Cancel
        </button>
        <button type="submit" className="save-button">
          Save Changes
        </button>
      </div>
    </form>
  );
}

export default TripForm;