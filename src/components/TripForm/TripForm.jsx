import React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

function TripForm({ tripData, onChange, onSubmit, onCancel, submitLabel = 'Save' }) {
  const trip_name  = tripData?.trip_name  || '';
  const start_date = tripData?.start_date || '';
  const end_date   = tripData?.end_date   || '';
  const today      = new Date().toISOString().split('T')[0];

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="trip_name">Trip Name</Label>
        <Input
          id="trip_name"
          name="trip_name"
          value={trip_name}
          onChange={onChange}
          required
          placeholder="Enter trip name"
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="start_date">Start Date</Label>
        <Input
          id="start_date"
          name="start_date"
          type="date"
          value={start_date}
          onChange={onChange}
          required
          min={today}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="end_date">End Date</Label>
        <Input
          id="end_date"
          name="end_date"
          type="date"
          value={end_date}
          onChange={onChange}
          required
          min={start_date || today}
        />
      </div>
      <div className="flex gap-3 pt-2">
        <Button type="submit" className="flex-1">{submitLabel}</Button>
        <Button type="button" variant="outline" className="flex-1" onClick={onCancel}>Cancel</Button>
      </div>
    </form>
  );
}

export default TripForm;