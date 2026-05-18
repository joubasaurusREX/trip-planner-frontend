export const validateForm = (selectedLocation, arrivalDate, departureDate) => {
  if (!selectedLocation) {
    return 'Please select a location from the suggestions';
  }

  if (!selectedLocation.coordinates || selectedLocation.coordinates.length !== 2) {
    return 'Invalid location coordinates';
  }

  if (!arrivalDate) {
    return 'Please select an arrival date';
  }

  if (!departureDate) {
    return 'Please select a departure date';
  }

  if (new Date(departureDate) <= new Date(arrivalDate)) {
    return 'Departure date must be after arrival date';
  }

  const coordinates = [
    parseFloat(selectedLocation.coordinates[0]),
    parseFloat(selectedLocation.coordinates[1])
  ];

  if (isNaN(coordinates[0]) || isNaN(coordinates[1])) {
    return 'Invalid coordinates format';
  }

  return null;
};