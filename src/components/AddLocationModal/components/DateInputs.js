import React from 'react';

export const DateInputs = ({
  arrivalDate,
  departureDate,
  setArrivalDate,
  setDepartureDate
}) => {
  const today = new Date().toISOString().split('T')[0];

  return (
    <>
      <div className="form-group">
        <label htmlFor="arrival-date">Arrival Date</label>
        <input
          id="arrival-date"
          type="date"
          min={today}
          value={arrivalDate}
          onChange={(e) => {
            setArrivalDate(e.target.value);
            if (departureDate && new Date(e.target.value) >= new Date(departureDate)) {
              setDepartureDate('');
            }
          }}
        />
      </div>
      
      <div className="form-group">
        <label htmlFor="departure-date">Departure Date</label>
        <input
          id="departure-date"
          type="date"
          min={arrivalDate || today}
          value={departureDate}
          onChange={(e) => setDepartureDate(e.target.value)}
          disabled={!arrivalDate}
        />
      </div>
    </>
  );
};