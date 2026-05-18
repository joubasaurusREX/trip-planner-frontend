import React, { useState, useRef, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export const CountrySearch = ({
  countrySearch,
  setCountrySearch,
  selectedCountry,
  setSelectedCountry,
  onCountrySelect,
  MAPBOX_ACCESS_TOKEN,
}) => {
  const [suggestions, setSuggestions] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectionMade, setSelectionMade] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (selectionMade) return;

    const fetchCountries = async () => {
      if (!countrySearch || countrySearch.length < 2) {
        setSuggestions([]);
        return;
      }
      setIsLoading(true);
      try {
        const params = new URLSearchParams({
          access_token: MAPBOX_ACCESS_TOKEN,
          types: 'country',
          limit: 5,
          language: 'en',
        });
        const res = await fetch(
          `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(countrySearch)}.json?${params}`
        );
        if (!res.ok) throw new Error('Failed to fetch countries');
        const data = await res.json();
        setSuggestions(data.features || []);
      } catch (err) {
        console.error('Error fetching countries:', err);
      } finally {
        setIsLoading(false);
      }
    };

    const timeout = setTimeout(fetchCountries, 300);
    return () => clearTimeout(timeout);
  }, [countrySearch, MAPBOX_ACCESS_TOKEN, selectionMade]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setSuggestions([]);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (suggestion) => {
    onCountrySelect(suggestion);
    setSuggestions([]);
    setSelectionMade(true);
  };

  const handleChange = (e) => {
    setCountrySearch(e.target.value);
    setSelectedCountry(null);
    if (selectionMade) setSelectionMade(false);
  };

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor="country">
        Country{' '}
        <span className="text-xs text-muted-foreground">(optional — narrows location search)</span>
      </Label>
      <div ref={containerRef} className="relative">
        <Input
          id="country"
          type="text"
          placeholder="Search for a country"
          value={countrySearch}
          onChange={handleChange}
          autoComplete="off"
        />
        {isLoading && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2 size-4 rounded-full border-2 border-muted border-t-foreground animate-spin" />
        )}
        {suggestions.length > 0 && !selectionMade && (
          <ul className="absolute top-full left-0 right-0 z-50 mt-1 bg-white dark:bg-zinc-900 border rounded-md shadow-md max-h-48 overflow-y-auto">
            {suggestions.map((s) => (
              <li
                key={s.id}
                className="px-3 py-2 text-sm cursor-pointer hover:bg-accent"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => handleSelect(s)}
              >
                {s.place_name}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};
