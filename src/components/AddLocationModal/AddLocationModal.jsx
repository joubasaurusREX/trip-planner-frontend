import React, { useState, useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { CountrySearch } from './components/CountrySearch';
import { LocationSearch } from './components/LocationSearch';
import { DateInputs } from './components/DateInputs';
import { validateForm } from './utils/validation';

const AddLocationModal = ({ isOpen, onClose, onAddLocation }) => {
  const [locationSearch, setLocationSearch] = useState('');
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [arrivalDate, setArrivalDate] = useState('');
  const [departureDate, setDepartureDate] = useState('');
  const [error, setError] = useState('');
  const [country, setCountry] = useState('');
  const [city, setCity] = useState('');
  const [countrySearch, setCountrySearch] = useState('');
  const [selectedCountry, setSelectedCountry] = useState(null);

  const MAPBOX_ACCESS_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN;

  const resetForm = () => {
    setLocationSearch('');
    setSelectedLocation(null);
    setArrivalDate('');
    setDepartureDate('');
    setError('');
    setCountry('');
    setCity('');
    setCountrySearch('');
    setSelectedCountry(null);
  };

  useEffect(() => {
    if (isOpen) resetForm();
  }, [isOpen]);

  const handleLocationSelect = (suggestion) => {
    setLocationSearch(suggestion.place_name);
    if (!suggestion.center || suggestion.center.length !== 2) {
      setError('Invalid location coordinates received');
      return;
    }
    const context = suggestion.context || [];
    const countryData = context.find(item => item.id.startsWith('country'));
    const cityData = context.find(item => item.id.startsWith('place'));
    setCountry(countryData ? countryData.text : '');
    setCity(cityData ? cityData.text : suggestion.text);
    setSelectedLocation({
      location_id: uuidv4(),
      address: suggestion.place_name,
      coordinates: [parseFloat(suggestion.center[0]), parseFloat(suggestion.center[1])],
      city: cityData ? cityData.text : suggestion.text,
      country: countryData ? countryData.text : '',
      place_id: suggestion.id,
    });
  };

  const handleCountrySelect = (selected) => {
    setSelectedCountry(selected);
    setCountrySearch(selected.place_name);
    setCountry(selected.place_name);
    setLocationSearch('');
    setSelectedLocation(null);
    setCity('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const validationError = validateForm(selectedLocation, arrivalDate, departureDate);
    if (validationError) { setError(validationError); return; }
    onAddLocation({ ...selectedLocation, arrival_date: arrivalDate, departure_date: departureDate, city, country });
    onClose();
    resetForm();
  };

  const handleCancel = () => { resetForm(); onClose(); };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) handleCancel(); }}>
      <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add Location</DialogTitle>
        </DialogHeader>

        {error && (
          <div className="text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-md px-3 py-2">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <CountrySearch
            countrySearch={countrySearch}
            setCountrySearch={setCountrySearch}
            selectedCountry={selectedCountry}
            setSelectedCountry={setSelectedCountry}
            onCountrySelect={handleCountrySelect}
            MAPBOX_ACCESS_TOKEN={MAPBOX_ACCESS_TOKEN}
          />

          <LocationSearch
            locationSearch={locationSearch}
            setLocationSearch={setLocationSearch}
            selectedCountry={selectedCountry}
            onLocationSelect={handleLocationSelect}
            MAPBOX_ACCESS_TOKEN={MAPBOX_ACCESS_TOKEN}
          />

          <DateInputs
            arrivalDate={arrivalDate}
            departureDate={departureDate}
            setArrivalDate={setArrivalDate}
            setDepartureDate={setDepartureDate}
          />

          <div className="flex gap-2 justify-end pt-2">
            <Button type="button" variant="outline" onClick={handleCancel}>
              Cancel
            </Button>
            <Button type="submit" disabled={!selectedLocation || !arrivalDate || !departureDate}>
              Add Location
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default AddLocationModal;
