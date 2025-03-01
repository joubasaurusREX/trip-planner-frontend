import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './TripMap.css';

// Fix Leaflet default marker icon issue
const defaultIcon = L.icon({
  iconUrl: '/marker-icon.png',
  iconRetinaUrl: '/marker-icon-2x.png',
  shadowUrl: '/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  tooltipAnchor: [16, -28],
  shadowSize: [41, 41]
});

L.Marker.prototype.options.icon = defaultIcon;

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
      icon={L.icon({
        iconUrl: '/my-location-marker.png', // You'll need to add this icon
        iconSize: [25, 41],
        iconAnchor: [12, 41],
      })}
    >
    </Marker>
  );
}

function MapClickHandler({ onLocationAdd }) {
  useMapEvents({
    click: (e) => {
      onLocationAdd(e.latlng);
    },
  });
  return null;
}

function TripMap({ locations, onLocationAdd }) {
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
      <MapContainer 
        center={center} 
        zoom={zoom} 
        style={{ height: '100%', width: '100%' }}
      >
        {/* Map header with title and instructions */}
        <div className="map-header">
          <h2>Trip Locations</h2>
          <p>Click on the map to add locations</p>
        </div>

        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        />
        <LocationMarker />
        <MapClickHandler onLocationAdd={onLocationAdd} />
        {locations.map((location, index) => (
          <Marker
            key={location.location_id}
            position={[location.latitude, location.longitude]}
          />
        ))}
      </MapContainer>
    </div>
  );
}

export default TripMap;