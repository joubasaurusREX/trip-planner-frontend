import React, { useState, useEffect, useRef } from 'react';
import './AddLocationModal.css';
import { v4 as uuidv4 } from 'uuid'; // You may need to install this: npm install uuid

const AddLocationModal = ({ isOpen, onClose, onSubmit }) => {
  const [locationSearch, setLocationSearch] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [arrivalDate, setArrivalDate] = useState('');
  const [departureDate, setDepartureDate] = useState('');
  const [error, setError] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [country, setCountry] = useState('');
  const [city, setCity] = useState('');
  
  const inputRef = useRef(null);
  const suggestionListRef = useRef(null);
  
  // Your Mapbox access token - store this in an environment variable in production
  const MAPBOX_ACCESS_TOKEN = process.env.REACT_APP_MAPBOX_TOKEN;

  // Reset form when modal opens
  useEffect(() => {
    if (isOpen) {
      resetForm();
      // Focus the input after a short delay to ensure the modal is rendered
      setTimeout(() => {
        if (inputRef.current) {
          inputRef.current.focus();
        }
      }, 100);
    }
  }, [isOpen]);

  const resetForm = () => {
    setLocationSearch('');
    setSuggestions([]);
    setSelectedLocation(null);
    setArrivalDate('');
    setDepartureDate('');
    setError('');
    setIsLoading(false);
    setHighlightedIndex(-1);
    setCountry('');  // Add this line
    setCity('');     // Add this line
  };

  // Fetch location suggestions from Mapbox
  useEffect(() => {
    const fetchSuggestions = async () => {
      // Don't search until at least 3 characters are entered
      if (!locationSearch || locationSearch.length < 3) {
        setSuggestions([]);
        return;
      }

      setIsLoading(true);
      try {
        const response = await fetch(
          `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(locationSearch)}.json?` + 
          new URLSearchParams({
            access_token: MAPBOX_ACCESS_TOKEN,
            types: 'address,place,poi,neighborhood,locality,district',
            limit: 5,
            language: 'en',
            fuzzyMatch: true,
            autocomplete: true
          })
        );

        if (!response.ok) {
          throw new Error('Failed to fetch location suggestions');
        }

        const data = await response.json();
        setSuggestions(data.features || []);
      } catch (err) {
        console.error('Error fetching location suggestions:', err);
        setError('Failed to load location suggestions. Please try again.');
      } finally {
        setIsLoading(false);
      }
    };

    // Debounce the API calls
    const timeoutId = setTimeout(fetchSuggestions, 300);
    return () => clearTimeout(timeoutId);
  }, [locationSearch]);

  // Handle keyboard navigation in suggestions list
  const handleKeyDown = (e) => {
    if (suggestions.length === 0) return;

    // Arrow down
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex(prev => 
        prev < suggestions.length - 1 ? prev + 1 : prev
      );
    } 
    // Arrow up
    else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex(prev => prev > 0 ? prev - 1 : 0);
    } 
    // Enter to select
    else if (e.key === 'Enter' && highlightedIndex >= 0) {
      e.preventDefault();
      handleLocationSelect(suggestions[highlightedIndex]);
    } 
    // Escape to close suggestions
    else if (e.key === 'Escape') {
      setSuggestions([]);
      setHighlightedIndex(-1);
    }
  };

  // Scroll to highlighted item
  useEffect(() => {
    if (suggestionListRef.current && highlightedIndex >= 0) {
      const highlightedElement = suggestionListRef.current.children[highlightedIndex];
      if (highlightedElement) {
        highlightedElement.scrollIntoView({
          behavior: 'smooth',
          block: 'nearest'
        });
      }
    }
  }, [highlightedIndex]);

  const handleLocationSelect = (suggestion) => {
    setLocationSearch(suggestion.place_name);
    
    // Ensure coordinates are present and in the correct format
    if (!suggestion.center || suggestion.center.length !== 2) {
      setError('Invalid location coordinates received');
      return;
    }

    // Extract location components from Mapbox
    const context = suggestion.context || [];
    const countryData = context.find(item => item.id.startsWith('country'));
    const cityData = context.find(item => item.id.startsWith('place'));
    
    // Set city and country
    setCountry(countryData ? countryData.text : '');
    setCity(cityData ? cityData.text : suggestion.text);

    // Create location object with coordinates
    setSelectedLocation({
      location_id: uuidv4(),
      address: suggestion.place_name,
      coordinates: [
        parseFloat(suggestion.center[0]), // longitude
        parseFloat(suggestion.center[1])  // latitude
      ],
      city: cityData ? cityData.text : suggestion.text,
      country: countryData ? countryData.text : '',
      place_id: suggestion.id
    });
    
    setSuggestions([]);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    // Validation
    if (!selectedLocation) {
      setError('Please select a location from the suggestions');
      return;
    }

    if (!arrivalDate) {
      setError('Please select an arrival date');
      return;
    }

    if (!departureDate) {
      setError('Please select a departure date');
      return;
    }

    if (new Date(departureDate) <= new Date(arrivalDate)) {
      setError('Departure date must be after arrival date');
      return;
    }

    // Create location object to pass to parent
    const locationData = {
      ...selectedLocation,
      arrival_date: arrivalDate,
      departure_date: departureDate
    };

    onSubmit(locationData);
  };

  if (!isOpen) return null;

  const today = new Date().toISOString().split('T')[0];

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        <h2>Add Trip Location</h2>
        
        {error && <div className="error-message">{error}</div>}
        
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="location">Location</label>
            <div className="location-search">
              <input
                id="location"
                ref={inputRef}
                type="text"
                placeholder="Search for a city, region, or country"
                value={locationSearch}
                onChange={(e) => setLocationSearch(e.target.value)}
                onKeyDown={handleKeyDown}
                autoComplete="off"
              />
              {isLoading && <div className="search-loader"></div>}
              
              {suggestions.length > 0 && (
                <ul className="suggestions-list" ref={suggestionListRef}>
                  {suggestions.map((suggestion, index) => (
                    <li
                      key={suggestion.id}
                      onClick={() => handleLocationSelect(suggestion)}
                      className={index === highlightedIndex ? 'highlighted' : ''}
                      onMouseEnter={() => setHighlightedIndex(index)}
                    >
                      {suggestion.place_name}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="country">Country</label>
            <input
              id="country"
              type="text"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              placeholder="Country will be auto-filled"
              readOnly
            />
          </div>

          <div className="form-group">
            <label htmlFor="city">City</label>
            <input
              id="city"
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="City will be auto-filled"
              readOnly
            />
          </div>
          
          <div className="form-group">
            <label htmlFor="arrival-date">Arrival Date</label>
            <input
              id="arrival-date"
              type="date"
              min={today}
              value={arrivalDate}
              onChange={(e) => {
                setArrivalDate(e.target.value);
                // Reset departure date if it's before new arrival date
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
          
          <div className="modal-buttons">
            <button type="button" onClick={onClose}>Cancel</button>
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