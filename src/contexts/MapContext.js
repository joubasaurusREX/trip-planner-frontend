import React, { createContext, useContext, useState } from 'react';

const MapContext = createContext();

export function MapProvider({ children }) {
  const [markers, setMarkers] = useState([]);

  const addMarker = async (address) => {
    try {
      // Using OpenStreetMap Nominatim API for geocoding (free)
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address)}`
      );
      const data = await response.json();

      if (data && data[0]) {
        setMarkers(prev => [...prev, {
          position: [parseFloat(data[0].lat), parseFloat(data[0].lon)],
          address: data[0].display_name
        }]);
      }
    } catch (error) {
      console.error('Error geocoding address:', error);
    }
  };

  return (
    <MapContext.Provider value={{ markers, addMarker }}>
      {children}
    </MapContext.Provider>
  );
}

export const useMap = () => useContext(MapContext);