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
  const countryInputRef = useRef(null);
  const countrySuggestionsRef = useRef(null);
  
  // Fetch country suggestions based on search input
  useEffect(() => {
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
  }, [countrySearch, MAPBOX_ACCESS_TOKEN]);
  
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
    
    // Force focus away from the input to prevent re-opening
    if (countryInputRef.current) {
      countryInputRef.current.blur();
    }
  };
  
  // Add an effect to ensure suggestions stay cleared after a selection
  useEffect(() => {
    if (selectedCountry) {
      setCountrySuggestions([]);
    }
  }, [selectedCountry]);
  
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
          onChange={(e) => {
            setCountrySearch(e.target.value);
            setSelectedCountry(null);
          }}
          autoComplete="off"
          onBlur={() => {
            setTimeout(() => {
              setCountrySuggestions([]);
            }, 200);
          }}
        />
        {isLoading && <div className="search-loader"></div>}
        
        {countrySuggestions.length > 0 && (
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