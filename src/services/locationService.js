import { supabase } from './supabaseClient';

/**
 * Fetches all locations for a trip
 * @param {string} tripId - The ID of the trip
 * @returns {Promise<Array>} Array of locations
 */
export const getLocations = async (tripId) => {
  const { data, error } = await supabase
    .from('locations')
    .select('*')
    .eq('trip_id', tripId)
    .order('order_index');

  if (error) throw error;
  return data || [];
};

/**
 * Adds a location to a trip
 * @param {string} tripId - The ID of the trip
 * @param {Object} locationData - The location data
 * @returns {Promise<Object>} Created location
 */
export const addLocation = async (tripId, locationData) => {
  // Extract coordinates
  let latitude, longitude;
  
  if (locationData.coordinates && locationData.coordinates.length === 2) {
    // Direct coordinates array [longitude, latitude] (Mapbox format)
    longitude = locationData.coordinates[0];
    latitude = locationData.coordinates[1];
  } else if (locationData.geometry && locationData.geometry.coordinates) {
    // GeoJSON format
    longitude = locationData.geometry.coordinates[0];
    latitude = locationData.geometry.coordinates[1];
  } else {
    throw new Error("Cannot extract coordinates from location data");
  }
  
  // Create location object to save to database - using the correct column names
  const newLocation = {
    trip_id: tripId,
    location_name: locationData.city || "Unnamed Location",
    address: locationData.address || locationData.place_name || "Unnamed Location",
    latitude: latitude,
    longitude: longitude,
    order_index: locationData.order_index || 0,
    arrival_date: locationData.arrival_date || null,
    departure_date: locationData.departure_date || null,
    notes: locationData.notes || ""
  };
  
  const { data, error } = await supabase
    .from('locations')
    .insert(newLocation)
    .select();
  
  if (error) throw error;
  if (!data || data.length === 0) throw new Error("Location was saved but no data was returned");
  
  return data[0];
};

/**
 * Deletes a location
 * @param {string} locationId - The ID of the location to delete
 * @returns {Promise<void>}
 */
export const deleteLocation = async (locationId) => {
  const { error } = await supabase
    .from('locations')
    .delete()
    .eq('location_id', locationId);
  
  if (error) throw error;
};

/**
 * Updates a location's order index
 * @param {string} locationId - The ID of the location
 * @param {number} orderIndex - The new order index
 * @returns {Promise<void>}
 */
export const updateLocationOrder = async (locationId, orderIndex) => {
  const { error } = await supabase
    .from('locations')
    .update({ order_index: orderIndex })
    .eq('location_id', locationId);
  
  if (error) throw error;
};