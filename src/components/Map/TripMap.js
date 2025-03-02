import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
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
    <Marker 
      position={position}
      icon={DefaultIcon}
    >
      <Popup>You are here</Popup>
    </Marker>
  );
}

// Removed MapEvents component since the map should be view-only

function TripMap({ locations = [] }) {
  const [center, setCenter] = useState([51.505, -0.09]); // Default to London
  const zoom = 13;

  useEffect(() => {
    // Get user's location on component mount
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setCenter([
            position.coords.latitude,
            position.coords.longitude
          ]);
        },
        (error) => {
          console.error("Error getting location:", error);
        }
      );
    }
  }, []);

  return (
    <div className="map-section">
      <div className="map-header">
        <h2>Trip Locations</h2>
        <p>Map view of your trip destinations</p>
      </div>
      <MapContainer 
        center={center} 
        zoom={zoom} 
        className="leaflet-container"
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        />
        <LocationMarker />
        {locations.map((location, index) => (
          <Marker
            key={location.location_id || index}
            position={[location.latitude, location.longitude]}
          >
            <Popup>{location.address || `Location ${index + 1}`}</Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}

export default TripMap;