import React, { useState, useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid';
import './AddLocationModal.css';
import { CountrySearch } from './components/CountrySearch';
import { LocationSearch } from './components/LocationSearch';
import { DateInputs } from './components/DateInputs';
import { validateForm } from './utils/validation';

// Change the prop name from onSubmit to onAddLocation
const AddLocationModal = ({ isOpen, onClose, onAddLocation }) => {
  const [locationSearch, setLocationSearch] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [arrivalDate, setArrivalDate] = useState('');
  const [departureDate, setDepartureDate] = useState('');
  const [error, setError] = useState('');
  const [country, setCountry] = useState('');
  const [city, setCity] = useState('');
  const [countrySearch, setCountrySearch] = useState('');
  const [selectedCountry, setSelectedCountry] = useState(null);

  const MAPBOX_ACCESS_TOKEN = process.env.REACT_APP_MAPBOX_TOKEN;

  // Function to reset all form state
  const resetForm = () => {
    setLocationSearch('');
    setSuggestions([]);
    setSelectedLocation(null);
    setArrivalDate('');
    setDepartureDate('');
    setError('');
    setCountry('');
    setCity('');
    setCountrySearch('');
    setSelectedCountry(null);
  };
  
  // Reset form when modal is opened
  useEffect(() => {
    if (isOpen) {
      resetForm();
    }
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
      coordinates: [
        parseFloat(suggestion.center[0]),
        parseFloat(suggestion.center[1])
      ],
      city: cityData ? cityData.text : suggestion.text,
      country: countryData ? countryData.text : '',
      place_id: suggestion.id
    });
  };

  const handleCountrySelect = (country) => {
    setSelectedCountry(country);
    setCountrySearch(country.place_name);
    setCountry(country.place_name);
    setLocationSearch('');
    setSuggestions([]);
    setSelectedLocation(null);
    setCity('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    const validationError = validateForm(selectedLocation, arrivalDate, departureDate);
    if (validationError) {
      setError(validationError);
      return;
    }

    const locationData = {
      ...selectedLocation,
      arrival_date: arrivalDate,
      departure_date: departureDate,
      city,
      country
    };

    // Call onAddLocation instead of onSubmit
    onAddLocation(locationData);
    onClose();
    resetForm(); // Reset form after submission
  };

  // Also reset form when clicking Cancel button
  const handleCancel = () => {
    resetForm();
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={handleCancel}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Add Location</h2>
          <button className="close-button" onClick={onClose}>×</button>
        </div>
        {error && <div className="error-message">{error}</div>}
        
        <form onSubmit={handleSubmit}>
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

          <div className="modal-buttons">
            <button type="button" onClick={handleCancel}>Cancel</button>
            <button 
              type="submit" 
              disabled={!selectedLocation || !arrivalDate || !departureDate}
            >
              Add Location
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddLocationModal;