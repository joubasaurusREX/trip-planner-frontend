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