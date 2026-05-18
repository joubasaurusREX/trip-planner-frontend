/**
 * Formats a location from the database to the format expected by components
 * @param {Object} dbLocation - The location from the database
 * @returns {Object} Formatted location
 */
export const formatLocationForUi = (dbLocation) => {
  return {
    ...dbLocation,
    coordinates: [dbLocation.longitude, dbLocation.latitude],
    place_name: dbLocation.address || `Location ${dbLocation.order_index + 1}`,
    address: dbLocation.address || `Location ${dbLocation.order_index + 1}`,
    city: dbLocation.location_name
  };
};

/**
 * Creates a temporary location object
 * @param {Object} locationData - The location data
 * @param {string} tripId - The trip ID
 * @returns {Object} Temporary location
 */
export const createTempLocation = (locationData, tripId) => {
  return {
    ...locationData,
    location_id: 'temp_' + Date.now(),
    trip_id: tripId,
    is_temporary: true,
    coordinates: locationData.coordinates || 
              (locationData.geometry ? [locationData.geometry.coordinates[0], locationData.geometry.coordinates[1]] : [0, 0]),
    address: locationData.address || locationData.place_name || "Unnamed Location"
  };
};

/**
 * Validates location data
 * @param {Object} locationData - The location data to validate
 * @returns {string|null} Error message or null if valid
 */
export const validateLocationData = (locationData) => {
  if (!locationData) {
    return "No location data provided";
  }
  
  if (!locationData.coordinates && !locationData.geometry) {
    return "Location data missing coordinates";
  }
  
  return null;
};

/**
 * Extracts longitude and latitude from supported location payload formats
 * @param {Object} locationData - The source location payload
 * @returns {{ longitude: number, latitude: number }} Coordinates
 */
export const extractCoordinates = (locationData) => {
  if (locationData?.coordinates?.length === 2) {
    return {
      longitude: parseFloat(locationData.coordinates[0]),
      latitude: parseFloat(locationData.coordinates[1])
    };
  }

  if (locationData?.geometry?.coordinates?.length >= 2) {
    return {
      longitude: parseFloat(locationData.geometry.coordinates[0]),
      latitude: parseFloat(locationData.geometry.coordinates[1])
    };
  }

  throw new Error('Cannot extract coordinates from location data');
};

/**
 * Builds the location payload expected by the `locations` table
 * @param {string} tripId - Trip identifier
 * @param {Object} locationData - Location payload from UI or external API
 * @returns {Object} Database-ready location payload
 */
export const toDatabaseLocationPayload = (tripId, locationData) => {
  const { longitude, latitude } = extractCoordinates(locationData);

  return {
    trip_id: tripId,
    location_name: locationData.city || 'Unnamed Location',
    address: locationData.address || locationData.place_name || 'Unnamed Location',
    latitude,
    longitude,
    order_index: locationData.order_index || 0,
    arrival_date: locationData.arrival_date || null,
    departure_date: locationData.departure_date || null,
    notes: locationData.notes || ''
  };
};