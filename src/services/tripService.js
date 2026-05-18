import { supabase } from './supabaseClient';

const getAuthenticatedUser = async () => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('User not authenticated');
  return user;
};

export const getUserTrips = async () => {
  await getAuthenticatedUser();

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

  if (error) throw new Error(error.message);
  return trips;
};

export const createTrip = async (tripData) => {
  const user = await getAuthenticatedUser();

  const { data, error } = await supabase
    .from('trips')
    .insert([{
      trip_name: tripData.trip_name,
      start_date: tripData.start_date,
      end_date: tripData.end_date,
      user_id: user.id,
      created_at: new Date().toISOString(),
    }])
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
};

export const shareTrip = async (tripId, userEmail) => {
  await getAuthenticatedUser();

  const { data: users, error: userError } = await supabase
    .rpc('get_user_id_by_email', { email: userEmail });

  if (userError || !users || users.length === 0) {
    throw new Error('User not found');
  }

  const { error: sharingError } = await supabase
    .from('trip_users')
    .insert({ trip_id: tripId, user_id: users[0].id, role: 'viewer' });

  if (sharingError) throw new Error(`Failed to share trip: ${sharingError.message}`);
};