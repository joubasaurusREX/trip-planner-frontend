import React, { useRef } from 'react';
import { useCountrySearch } from '../../hooks/useCountrySearch';
import { useClickOutside } from '../../hooks/useClickOutside';

export const CountrySearch = ({
  countrySearch,
  setCountrySearch,
  setSelectedCountry,
  onCountrySelect,
  MAPBOX_ACCESS_TOKEN
}) => {
  const countryInputRef = useRef(null);
  const countrySuggestionsRef = useRef(null);
  
  const { countrySuggestions, isLoading } = useCountrySearch(countrySearch, MAPBOX_ACCESS_TOKEN);

  useClickOutside(countrySuggestionsRef, () => setSelectedCountry(null));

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
        />
        {isLoading && <div className="search-loader"></div>}
        
        {countrySuggestions.length > 0 && (
          <ul className="suggestions-list" ref={countrySuggestionsRef}>
            {countrySuggestions.map((suggestion) => (
              <li
                key={suggestion.id}
                onClick={() => onCountrySelect(suggestion)}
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