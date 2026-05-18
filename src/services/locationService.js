import { supabase } from './supabaseClient';
import { toDatabaseLocationPayload } from '../utils/locationUtils';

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
  const newLocation = toDatabaseLocationPayload(tripId, locationData);
  
  const { data, error } = await supabase
    .from('locations')
    .insert(newLocation)
    .select();
  
  if (error) throw error;
  if (!data || data.length === 0) throw new Error('Location was saved but no data was returned');
  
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