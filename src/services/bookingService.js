import { neon } from './neonClient';

const BOOKING_COLUMNS = [
  'type', 'title', 'provider', 'reference', 'location_name', 'from_location',
  'to_location', 'start_date', 'start_time', 'end_date', 'end_time', 'source_email_id',
];

/** All bookings for a trip, in date and time order. */
export const getBookings = async (tripId) => {
  const { data, error } = await neon
    .from('bookings')
    .select('*')
    .eq('trip_id', tripId)
    .order('start_date', { ascending: true, nullsFirst: false })
    .order('start_time', { ascending: true, nullsFirst: true });

  if (error) throw new Error(error.message);
  return data || [];
};

/** Email ids already imported into this trip, so they aren't imported twice. */
export const getImportedEmailIds = async (tripId) => {
  const { data, error } = await neon
    .from('bookings')
    .select('source_email_id')
    .eq('trip_id', tripId)
    .not('source_email_id', 'is', null);

  if (error) throw new Error(error.message);
  return new Set((data || []).map((row) => row.source_email_id));
};

/** Saves parsed bookings to a trip and returns the saved rows. */
export const addBookings = async (tripId, bookings) => {
  if (!bookings.length) return [];
  const rows = bookings.map((booking) => {
    const row = { trip_id: tripId };
    for (const column of BOOKING_COLUMNS) row[column] = booking[column] ?? null;
    return row;
  });

  const { data, error } = await neon.from('bookings').insert(rows).select();
  if (error) throw new Error(error.message);
  return data || [];
};

export const deleteBooking = async (bookingId) => {
  const { error } = await neon.from('bookings').delete().eq('booking_id', bookingId);
  if (error) throw new Error(error.message);
};
