import React, { useState, useEffect, useRef } from 'react';

export const LocationSearch = ({
  locationSearch,
  setLocationSearch,
  selectedCountry,
  onLocationSelect,
  MAPBOX_ACCESS_TOKEN
}) => {
  const [suggestions, setSuggestions] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [selectionMade, setSelectionMade] = useState(false);
  const locationInputRef = useRef(null);
  const suggestionsListRef = useRef(null);
  
  useEffect(() => {
    if (selectionMade) {
      return;
    }

    const fetchLocationSuggestions = async () => {
      if (!locationSearch || locationSearch.length < 2) {
        setSuggestions([]);
        return;
      }

      setIsLoading(true);
      try {
        const queryParams = new URLSearchParams({
          access_token: MAPBOX_ACCESS_TOKEN,
          types: 'address,poi,place',
          limit: 5,
          language: 'en',
        });

        if (selectedCountry && selectedCountry.center) {
          queryParams.append('proximity', `${selectedCountry.center[0]},${selectedCountry.center[1]}`);
          queryParams.append('country', selectedCountry.properties.short_code);
        }

        const response = await fetch(
          `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(locationSearch)}.json?${queryParams}`
        );

        if (!response.ok) throw new Error('Failed to fetch locations');
        
        const data = await response.json();
        setSuggestions(data.features || []);
      } catch (err) {
        console.error('Error fetching locations:', err);
      } finally {
        setIsLoading(false);
      }
    };

    const timeoutId = setTimeout(fetchLocationSuggestions, 300);
    return () => clearTimeout(timeoutId);
  }, [locationSearch, selectedCountry, MAPBOX_ACCESS_TOKEN, selectionMade]); 
  
  const handleKeyDown = (e) => {
    if (suggestions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex(prev => 
        prev === suggestions.length - 1 ? 0 : prev + 1
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex(prev => 
        prev <= 0 ? suggestions.length - 1 : prev - 1
      );
    } else if (e.key === 'Enter' && highlightedIndex >= 0) {
      e.preventDefault();
      handleLocationSelection(suggestions[highlightedIndex]);
    } else if (e.key === 'Escape') {
      setSuggestions([]);
    }
  };

  // Modified function to handle location selection
  const handleLocationSelection = (suggestion) => {
    onLocationSelect(suggestion);
    setSuggestions([]);
    setSelectionMade(true); // Set selection flag to true
    
    // Force focus away from input to prevent immediate reopening
    if (locationInputRef.current) {
      locationInputRef.current.blur();
    }
  };

  // Handle input change to reset selection state
  const handleInputChange = (e) => {
    setLocationSearch(e.target.value);
    if (selectionMade) {
      setSelectionMade(false);
    }
  };

  // Handle focus to manage selection state
  const handleInputFocus = () => {
    // Keep suggestions hidden when focusing after a selection
    if (selectionMade) {
      setSuggestions([]);
    }
  };

  // Handle clicks outside the suggestion list
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (locationInputRef.current && !locationInputRef.current.contains(event.target)) {
        setSuggestions([]);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="form-group">
      <label htmlFor="location">Location</label>
      <div className="location-search" ref={locationInputRef}>
        <input
          id="location"
          type="text"
          placeholder={selectedCountry ? `Search in ${selectedCountry.place_name}` : "Search for a location"}
          value={locationSearch}
          onChange={handleInputChange} // Use the new handler
          onFocus={handleInputFocus} // Add focus handler
          onKeyDown={handleKeyDown}
          autoComplete="off"
          disabled={!selectedCountry}
          // Add onBlur handler as additional safety
          onBlur={() => {
            // Small delay to allow click events to process first
            setTimeout(() => {
              if (!selectionMade) {
                setSuggestions([]);
              }
            }, 200);
          }}
        />
        {isLoading && <div className="search-loader"></div>}
        
        {suggestions.length > 0 && !selectionMade && ( // Only show if no selection was just made
          <ul 
            className="suggestions-list"
            ref={suggestionsListRef}
            onClick={(e) => e.stopPropagation()}
          >
            {suggestions.map((suggestion, index) => (
              <li
                key={suggestion.id}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handleLocationSelection(suggestion);
                }}
                onMouseDown={(e) => e.preventDefault()} // Prevent blur before click
                className={index === highlightedIndex ? 'highlighted' : ''}
              >
                {suggestion.place_name}
              </li>
            ))}
          </ul>
        )}
      </div>
      <p className="helper-text">Please select a country first, then search for a specific location</p>
    </div>
  );
};