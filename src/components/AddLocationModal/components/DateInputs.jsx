import React from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export const DateInputs = ({ arrivalDate, departureDate, setArrivalDate, setDepartureDate }) => {
  const today = new Date().toISOString().split('T')[0];

  return (
    <>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="arrival-date">Arrival Date</Label>
        <Input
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
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="departure-date">Departure Date</Label>
        <Input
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
