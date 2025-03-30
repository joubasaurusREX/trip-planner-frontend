import { addLocation } from '../services/locationService';

/**
 * Adds a test location to a trip
 * @param {string} tripId - The ID of the trip
 * @returns {Promise<Object>} The created location
 */
export const addTestLocation = async (tripId) => {
  if (!tripId) {
    console.error("No trip ID provided");
    return null;
  }
  
  try {
    const testLocation = {
      address: "Test Location " + new Date().toLocaleTimeString(),
      coordinates: [0, 51.5], // [longitude, latitude]
      city: "Test City",
      country: "Test Country",
      properties: {
        name: "Test Location"
      }
    };
    
    console.log("Adding test location to trip", tripId);
    const location = await addLocation(tripId, testLocation);
    console.log("Test location added successfully:", location);
    return location;
  } catch (err) {
    console.error("Failed to add test location:", err);
    throw err;
  }
};

// Add the function to the window object for console testing
if (typeof window !== 'undefined') {
  window.addTestLocation = addTestLocation;
}