import React from 'react';
import './TripForm.css';

function TripForm({ tripData, onChange, onSubmit, onCancel, submitLabel = 'Save' }) {
  const trip_name  = tripData?.trip_name  || '';
  const start_date = tripData?.start_date || '';
  const end_date   = tripData?.end_date   || '';
  const today      = new Date().toISOString().split('T')[0];

  return (
    <form onSubmit={onSubmit}>
      <div className="form-group">
        <label htmlFor="trip_name">Trip Name</label>
        <input
          type="text"
          id="trip_name"
          name="trip_name"
          value={trip_name}
          onChange={onChange}
          required
          placeholder="Enter trip name"
        />
      </div>

      <div className="form-group">
        <label htmlFor="start_date">Start Date</label>
        <input
          type="date"
          id="start_date"
          name="start_date"
          value={start_date}
          onChange={onChange}
          required
          min={today}
        />
      </div>

      <div className="form-group">
        <label htmlFor="end_date">End Date</label>
        <input
          type="date"
          id="end_date"
          name="end_date"
          value={end_date}
          onChange={onChange}
          required
          min={start_date || today}
        />
      </div>

      <button type="submit">{submitLabel}</button>
      <button type="button" onClick={onCancel}>Cancel</button>
    </form>
  );
}

export default TripForm;