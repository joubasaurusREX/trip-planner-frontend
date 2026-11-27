import { useState, useEffect } from 'react';
import { neon } from '../services/neonClient';
import { getLocations, addLocation, deleteLocation as deleteLocationService } from '../services/locationService';
import { formatLocationForUi, createTempLocation, validateLocationData } from '../utils/locationUtils';

export function useTripEditor(tripId) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [tripData, setTripData] = useState({
    trip_name: '',
    start_date: '',
    end_date: ''
  });
  const [locations, setLocations] = useState([]);

  // Load trip and locations
  const loadTripAndLocations = async () => {
    try {
      setLoading(true);
      console.log("Fetching trip data for ID:", tripId);

      // Fetch trip details
      const { data: tripData, error: tripError } = await neon
        .from('trips')
        .select('*')
        .eq('trip_id', tripId)
        .single();

      if (tripError) throw tripError;
      if (!tripData) throw new Error('Trip not found');

      console.log("Trip data loaded:", tripData);

      setTripData({
        trip_name: tripData.trip_name,
        start_date: tripData.start_date,
        end_date: tripData.end_date
      });

      // Fetch locations
      const locationData = await getLocations(tripId);
      console.log("Raw location data from database:", locationData);

      if (!locationData || locationData.length === 0) {
        console.log("No locations found for this trip");
        setLocations([]);
      } else {
        // Transform DB locations to the format expected by components
        const formattedLocations = locationData.map(formatLocationForUi);
        console.log("Formatted locations for components:", formattedLocations);
        setLocations(formattedLocations);
      }
    } catch (err) {
      console.error("Error fetching trip data:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Load data on mount
  useEffect(() => {
    if (tripId) {
      loadTripAndLocations();
    } else {
      setError("No trip ID provided");
      setLoading(false);
    }
  }, [tripId]);

  // Handle changes to trip form fields
  const handleTripFormChange = (e) => {
    const { name, value } = e.target;
    setTripData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Save trip form changes
  const handleSaveTrip = async () => {
    try {
      setError(null);
      const { error } = await neon
        .from('trips')
        .update({
          trip_name: tripData.trip_name,
          start_date: tripData.start_date,
          end_date: tripData.end_date,
          updated_at: new Date().toISOString()
        })
        .eq('trip_id', tripId);

      if (error) throw error;
      return true; // Success
    } catch (err) {
      setError(err.message);
      return false; // Failed
    }
  };

  // Add location
  const handleAddLocation = async (locationData) => {
    try {
      console.log("Adding location with data:", locationData);
      
      // Validate location data
      const validationError = validateLocationData(locationData);
      if (validationError) {
        throw new Error(validationError);
      }
      
      // Add location to database
      const newLocation = await addLocation(tripId, {
        ...locationData, 
        order_index: locationData.order_index ?? locations.length
      });
      console.log("Location saved successfully with data:", newLocation);
      
      // Format and add to state
      const formattedLocation = formatLocationForUi(newLocation);
      console.log("Formatted location to add to state:", formattedLocation);
      setLocations(prevLocations => [...prevLocations, formattedLocation]);
      return true;
    } catch (err) {
      console.error("Error saving location:", err);
      
      // Add temporary location to state
      try {
        const tempLocation = createTempLocation(locationData, tripId);
        console.log("Adding temporary location to state:", tempLocation);
        setLocations(prevLocations => [...prevLocations, tempLocation]);
      } catch (stateErr) {
        console.error("Failed to add location to state:", stateErr);
      }
      
      throw err; // Re-throw error for the caller to handle
    }
  };

  // Delete location
  const handleDeleteLocation = async (location) => {
    try {
      // Only call the service for non-temporary locations
      if (!location.is_temporary) {
        await deleteLocationService(location.location_id);
      }
      
      // Remove from state
      setLocations(prevLocations => 
        prevLocations.filter(loc => loc.location_id !== location.location_id)
      );
      return true;
    } catch (err) {
      console.error('Error deleting location:', err);
      throw err;
    }
  };

  return {
    loading,
    error,
    tripData,
    locations,
    handleTripFormChange,
    handleSaveTrip,
    handleAddLocation,
    handleDeleteLocation,
    refresh: loadTripAndLocations
  };
}