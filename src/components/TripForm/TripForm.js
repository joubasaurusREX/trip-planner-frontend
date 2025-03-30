import React from 'react';
import './TripForm.css';

function TripForm({ tripData, onChange, onSubmit, onCancel }) {
  // Add data transformation or fallbacks
  const formData = {
    Trip_name: tripData?.trip_name || '',
    Start_Date: tripData?.start_date || '',
    End_Date: tripData?.end_date || ''
  };
  
  return (
    <form onSubmit={onSubmit}>
      <div className="form-group">
        <label htmlFor="Trip_name">Trip Name</label>
        <input
          type="text"
          id="Trip_name"
          name="trip_name"
          value={formData.Trip_name}
          onChange={onChange}
          required
          placeholder="Enter trip name"
        />
      </div>

      <div className="form-group">
        <label htmlFor="Start_Date">Start Date</label>
        <input
          type="date"
          id="Start_Date"
          name="start_date"
          value={formData.Start_Date}
          onChange={onChange}
          required
          min={new Date().toISOString().split('T')[0]}
        />
      </div>

      <div className="form-group">
        <label htmlFor="End_Date">End Date</label>
        <input
          type="date"
          id="End_Date"
          name="end_date"
          value={formData.End_Date}
          onChange={onChange}
          required
          min={formData.Start_Date || new Date().toISOString().split('T')[0]}
        />
      </div>

      <button type="submit">Submit</button>
      <button type="button" onClick={onCancel}>Cancel</button>
    </form>
  );
}

export default TripForm;