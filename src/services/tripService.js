import { supabase } from './supabaseClient';

/**
 * Fetches all trips for the current user (owned and shared)
 * @returns {Promise<Array>} Array of trips
 */
export const getUserTrips = async () => {
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) {
    throw new Error('User not authenticated');
  }

  // Get all trips (owned and shared) - RLS will filter appropriately
  const { data: trips, error } = await supabase
    .from('trips')
    .select(`
      *,
      trip_users (
        user_id,
        role
      )
    `)
    .order('start_date', { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return trips;
};

/**
 * Creates a new trip
 * @param {Object} tripData - The trip data
 * @returns {Promise<Object>} Created trip
 */
export const createTrip = async (tripData) => {
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) {
    throw new Error('User not authenticated');
  }

  const { data, error } = await supabase
    .from('trips')
    .insert([{
      trip_name: tripData.Trip_name, // Changed from 'Trip_name' to 'trip_name'
      start_date: tripData.Start_Date, // Changed from 'Start_Date' to 'start_date'
      end_date: tripData.End_Date, // Changed from 'End_Date' to 'end_date'
      user_id: user.id, // Changed from 'User_Id' to 'user_id'
      created_at: new Date().toISOString()
    }])
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
};

/**
 * Shares a trip with another user
 * @param {string} tripId - The ID of the trip to share
 * @param {string} userEmail - The email of the user to share with
 * @returns {Promise<void>}
 */
export const shareTrip = async (tripId, userEmail) => {
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) {
    throw new Error('User not authenticated');
  }

  // First get the user ID through a secure method (this might need adjustment)
  // We can't directly access auth.users, so use a function or service to look up the user
  const { data: users, error: userError } = await supabase
    .rpc('get_user_id_by_email', { email: userEmail });

  if (userError || !users || users.length === 0) {
    throw new Error('User not found');
  }

  // Create the sharing record
  const { error: sharingError } = await supabase
    .from('trip_users')
    .insert({
      trip_id: tripId,
      user_id: users[0].id, // Get the first matching user
      role: 'viewer'
    });

  if (sharingError) {
    throw new Error('Failed to share trip: ' + sharingError.message);
  }
};

/**
 * Deletes a location from a trip
 * @param {string} tripId - The ID of the trip
 * @param {string} locationId - The ID of the location to delete
 * @returns {Promise<boolean>} True if the location was deleted
 */
export const deleteLocation = async (tripId, locationId) => {
  const { error } = await supabase
    .from('locations')
    .delete()
    .eq('location_id', locationId)
    .eq('trip_id', tripId);
    
  if (error) throw error;
  return true;
};