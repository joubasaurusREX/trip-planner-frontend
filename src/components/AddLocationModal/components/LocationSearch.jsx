import React, { useState, useEffect, useRef } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export const LocationSearch = ({
  locationSearch,
  setLocationSearch,
  selectedCountry,
  onLocationSelect,
  MAPBOX_ACCESS_TOKEN,
}) => {
  const [suggestions, setSuggestions] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [selectionMade, setSelectionMade] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (selectionMade) return;

    const fetchSuggestions = async () => {
      if (!locationSearch || locationSearch.length < 2) {
        setSuggestions([]);
        return;
      }
      setIsLoading(true);
      try {
        const params = new URLSearchParams({
          access_token: MAPBOX_ACCESS_TOKEN,
          types: 'address,poi,place',
          limit: 5,
          language: 'en',
        });
        if (selectedCountry?.center) {
          params.append('proximity', `${selectedCountry.center[0]},${selectedCountry.center[1]}`);
          if (selectedCountry.properties?.short_code) {
            params.append('country', selectedCountry.properties.short_code);
          }
        }
        const res = await fetch(
          `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(locationSearch)}.json?${params}`
        );
        if (!res.ok) throw new Error('Failed to fetch locations');
        const data = await res.json();
        setSuggestions(data.features || []);
      } catch (err) {
        console.error('Error fetching locations:', err);
      } finally {
        setIsLoading(false);
      }
    };

    const timeout = setTimeout(fetchSuggestions, 300);
    return () => clearTimeout(timeout);
  }, [locationSearch, selectedCountry, MAPBOX_ACCESS_TOKEN, selectionMade]);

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
    onLocationSelect(suggestion);
    setSuggestions([]);
    setSelectionMade(true);
  };

  const handleChange = (e) => {
    setLocationSearch(e.target.value);
    if (selectionMade) setSelectionMade(false);
  };

  const handleKeyDown = (e) => {
    if (!suggestions.length) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex(p => (p < suggestions.length - 1 ? p + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex(p => (p > 0 ? p - 1 : suggestions.length - 1));
    } else if (e.key === 'Enter' && highlightedIndex >= 0) {
      e.preventDefault();
      handleSelect(suggestions[highlightedIndex]);
    } else if (e.key === 'Escape') {
      setSuggestions([]);
    }
  };

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor="location">Location</Label>
      <div ref={containerRef} className="relative">
        <Input
          id="location"
          type="text"
          placeholder={
            selectedCountry
              ? `Search in ${selectedCountry.place_name}`
              : 'Search for a location'
          }
          value={locationSearch}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          autoComplete="off"
        />
        {isLoading && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2 size-4 rounded-full border-2 border-muted border-t-foreground animate-spin" />
        )}
        {suggestions.length > 0 && !selectionMade && (
          <ul className="absolute top-full left-0 right-0 z-50 mt-1 bg-white dark:bg-zinc-900 border rounded-md shadow-md max-h-48 overflow-y-auto">
            {suggestions.map((s, i) => (
              <li
                key={s.id}
                className={`px-3 py-2 text-sm cursor-pointer hover:bg-accent ${i === highlightedIndex ? 'bg-accent' : ''}`}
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
