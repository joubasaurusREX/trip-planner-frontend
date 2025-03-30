import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker as LeafletMarker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';
import './TripMap.css';

// Fix default icon issue
let DefaultIcon = L.icon({
  iconUrl: icon,
  shadowUrl: iconShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41]
});
L.Marker.prototype.options.icon = DefaultIcon;

function LocationMarker() {
  const [position, setPosition] = useState(null);
  const map = useMap();

  useEffect(() => {
    map.locate().on("locationfound", function (e) {
      setPosition(e.latlng);
      map.flyTo(e.latlng, map.getZoom());
    });
  }, [map]);

  return position === null ? null : (
    <LeafletMarker 
      position={position}
      icon={DefaultIcon}
    >
      <Popup>You are here</Popup>
    </LeafletMarker>
  );
}

// Component to handle map bounds based on markers
function MapBoundsHandler({ locations }) {
  const map = useMap();
  
  useEffect(() => {
    if (locations && locations.length > 0) {
      console.log("Setting map bounds based on locations:", locations);
      
      try {
        // Create an array of valid points
        const validLocations = locations.filter(loc => {
          // Make sure latitude and longitude values are available
          if (loc.latitude !== undefined && loc.longitude !== undefined) {
            return true;
          }
          if (loc.coordinates && loc.coordinates.length === 2) {
            return true;
          }
          return false;
        });
        
        if (validLocations.length > 0) {
          // Create bounds
          const bounds = L.latLngBounds();
          
          validLocations.forEach(loc => {
            // Check different possible formats for coordinates
            let lat, lng;
            
            if (loc.latitude !== undefined && loc.longitude !== undefined) {
              lat = loc.latitude;
              lng = loc.longitude;
            } else if (loc.coordinates && loc.coordinates.length === 2) {
              // Handle different coordinate order formats
              // Mapbox: [longitude, latitude]
              // Leaflet: [latitude, longitude]
              if (Math.abs(loc.coordinates[0]) <= 90) {
                // If first value is in latitude range (-90 to 90)
                lat = loc.coordinates[0];
                lng = loc.coordinates[1];
              } else {
                // Otherwise assume [longitude, latitude] format
                lat = loc.coordinates[1]; 
                lng = loc.coordinates[0];
              }
            }
            
            if (lat !== undefined && lng !== undefined) {
              bounds.extend([lat, lng]);
            }
          });
          
          if (bounds.isValid()) {
            map.fitBounds(bounds, { padding: [50, 50] });
          }
        }
      } catch (error) {
        console.error("Error setting map bounds:", error);
      }
    }
  }, [locations, map]);
  
  return null;
}

const Marker = ({ location }) => {
  console.log("Rendering marker for location:", location);
  
  // Check if location has valid coordinates
  if (!location || 
      (!location.coordinates && (location.latitude === undefined || location.longitude === undefined))) {
    console.warn("Invalid location data for marker:", location);
    return null;
  }

  // Determine position based on available data
  let position;
  if (location.latitude !== undefined && location.longitude !== undefined) {
    position = [location.latitude, location.longitude];
  } else if (location.coordinates) {
    // Leaflet expects [latitude, longitude] but Mapbox returns [longitude, latitude]
    position = [location.coordinates[1], location.coordinates[0]];
  }
  
  console.log("Marker position:", position);

  return (
    <LeafletMarker position={position}>
      <Popup>
        <div>
          <h3>{location.address || location.place_name || "Unnamed Location"}</h3>
          {location.city && <p>City: {location.city}</p>}
          {location.country && <p>Country: {location.country}</p>}
        </div>
      </Popup>
    </LeafletMarker>
  );
};

function TripMap({ locations = [] }) {
  console.log("TripMap received locations:", locations);
  
  const [center, setCenter] = useState([51.505, -0.09]); // Default to London
  const [zoom, setZoom] = useState(4);

  // Calculate center based on locations if available
  useEffect(() => {
    if (locations && locations.length > 0) {
      try {
        // Find a valid location to center on
        const validLocation = locations.find(loc => {
          return (loc.latitude !== undefined && loc.longitude !== undefined) || 
                 (loc.coordinates && loc.coordinates.length === 2);
        });
        
        if (validLocation) {
          let lat, lng;
          
          if (validLocation.latitude !== undefined && validLocation.longitude !== undefined) {
            lat = validLocation.latitude;
            lng = validLocation.longitude;
          } else if (validLocation.coordinates) {
            // Assume Mapbox format [longitude, latitude]
            lat = validLocation.coordinates[1];
            lng = validLocation.coordinates[0];
          }
          
          if (lat !== undefined && lng !== undefined) {
            setCenter([lat, lng]);
            setZoom(10);
          }
        }
      } catch (error) {
        console.error("Error setting map center:", error);
      }
    }
  }, [locations]);

  return (
    <MapContainer 
      center={center} 
      zoom={zoom} 
      style={{ height: '100%', width: '100%' }}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      
      {/* Add bounds handler */}
      <MapBoundsHandler locations={locations} />
      
      {/* Display all location markers */}
      {locations && locations.length > 0 && locations.map((location, index) => (
        <Marker key={location.location_id || `location-${index}`} location={location} />
      ))}
      
      <LocationMarker />
    </MapContainer>
  );
}

export default TripMap;