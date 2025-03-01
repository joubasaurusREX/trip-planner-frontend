import React from 'react';
import './TripForm.css';

function TripForm({ formData, handleChange, loading }) {
  return (
    <div>
      <div className="form-group">
        <label htmlFor="Trip_name">Trip Name</label>
        <input
          type="text"
          id="Trip_name"
          name="Trip_name"
          value={formData.Trip_name}
          onChange={handleChange}
          required
          placeholder="Enter trip name"
        />
      </div>

      <div className="form-group">
        <label htmlFor="Start_Date">Start Date</label>
        <input
          type="date"
          id="Start_Date"
          name="Start_Date"
          value={formData.Start_Date}
          onChange={handleChange}
          required
          min={new Date().toISOString().split('T')[0]}
        />
      </div>

      <div className="form-group">
        <label htmlFor="End_Date">End Date</label>
        <input
          type="date"
          id="End_Date"
          name="End_Date"
          value={formData.End_Date}
          onChange={handleChange}
          required
          min={formData.Start_Date || new Date().toISOString().split('T')[0]}
        />
      </div>
    </div>
  );
}

export default TripForm;