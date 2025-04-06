import React, { useState, useRef, useEffect } from 'react';

export const CountrySearch = ({
  countrySearch,
  setCountrySearch,
  selectedCountry,
  setSelectedCountry,
  onCountrySelect,
  MAPBOX_ACCESS_TOKEN
}) => {
  const [countrySuggestions, setCountrySuggestions] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectionMade, setSelectionMade] = useState(false); // Track when selection is made
  const countryInputRef = useRef(null);
  const countrySuggestionsRef = useRef(null);
  
  // Fetch country suggestions based on search input
  useEffect(() => {
    // Skip API call if a selection was just made
    if (selectionMade) {
      return;
    }

    const fetchCountrySuggestions = async () => {
      if (!countrySearch || countrySearch.length < 2) {
        setCountrySuggestions([]);
        return;
      }

      setIsLoading(true);
      try {
        const response = await fetch(
          `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(countrySearch)}.json?` + 
          new URLSearchParams({
            access_token: MAPBOX_ACCESS_TOKEN,
            types: 'country',
            limit: 5,
            language: 'en'
          })
        );

        if (!response.ok) throw new Error('Failed to fetch countries');
        
        const data = await response.json();
        setCountrySuggestions(data.features || []);
      } catch (err) {
        console.error('Error fetching countries:', err);
      } finally {
        setIsLoading(false);
      }
    };

    const timeoutId = setTimeout(fetchCountrySuggestions, 300);
    return () => clearTimeout(timeoutId);
  }, [countrySearch, MAPBOX_ACCESS_TOKEN, selectionMade]);
  
  // Handle clicks outside to close suggestions
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (countrySuggestionsRef.current && !countrySuggestionsRef.current.contains(event.target) &&
          countryInputRef.current && !countryInputRef.current.contains(event.target)) {
        setCountrySuggestions([]);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Handler for country selection that closes the suggestions
  const handleCountrySelection = (suggestion) => {
    onCountrySelect(suggestion);
    setCountrySuggestions([]);
    setSelectionMade(true); // Indicate a selection was made
    
    // Force focus away from the input to prevent re-opening
    if (countryInputRef.current) {
      countryInputRef.current.blur();
    }
  };
  
  // Reset selectionMade flag when user starts typing again
  const handleInputChange = (e) => {
    const value = e.target.value;
    setCountrySearch(value);
    setSelectedCountry(null);
    if (selectionMade) {
      setSelectionMade(false);
    }
  };
  
  // Clear suggestions when clicking directly into the input field after a selection
  const handleInputFocus = () => {
    if (selectedCountry) {
      setCountrySuggestions([]);
    }
  };
  
  return (
    <div className="form-group">
      <label htmlFor="country">Country</label>
      <div className="location-search">
        <input
          id="country"
          ref={countryInputRef}
          type="text"
          placeholder="Search for a country"
          value={countrySearch}
          onChange={handleInputChange}
          onFocus={handleInputFocus}
          autoComplete="off"
          onBlur={() => {
            // Add a delay to allow click events on suggestions to fire first
            setTimeout(() => {
              if (!selectionMade) {
                setCountrySuggestions([]);
              }
            }, 200);
          }}
        />
        {isLoading && <div className="search-loader"></div>}
        
        {countrySuggestions.length > 0 && !selectionMade && (
          <ul 
            className="suggestions-list" 
            ref={countrySuggestionsRef}
          >
            {countrySuggestions.map((suggestion) => (
              <li
                key={suggestion.id}
                onClick={() => handleCountrySelection(suggestion)}
                onMouseDown={(e) => e.preventDefault()}
              >
                {suggestion.place_name}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};