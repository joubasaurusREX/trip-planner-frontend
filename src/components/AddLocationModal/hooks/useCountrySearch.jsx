import { useState, useEffect } from 'react';

export const useCountrySearch = (countrySearch, MAPBOX_ACCESS_TOKEN) => {
  const [countrySuggestions, setCountrySuggestions] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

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
        setError('Failed to load countries. Please try again.');
      } finally {
        setIsLoading(false);
      }
    };

    const timeoutId = setTimeout(fetchCountrySuggestions, 300);
    return () => clearTimeout(timeoutId);
  }, [countrySearch, MAPBOX_ACCESS_TOKEN]);

  // Return the setter function too
  return { countrySuggestions, setCountrySuggestions, isLoading, error };
};