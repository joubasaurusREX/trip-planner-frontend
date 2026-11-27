import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { MapContainer, TileLayer, Marker as LeafletMarker, Popup, useMap, Polyline } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import iconUrl from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';
import './TripMap.css';
import logger from '../../utils/logger';
import polylineUtil from '@mapbox/polyline';
import FlightPaths, { useFlightRoutes } from './FlightPaths';

// Fix default icon issue
let DefaultIcon = L.icon({
  iconUrl: iconUrl,
  shadowUrl: iconShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41]
});

// --- Function to create numbered Pin DivIcons ---
const createNumberedIcon = (number, colorClass = 'icon-default') => {
  return L.divIcon({
    // Add 'map-pin' class for general pin styling
    // Keep colorClass for specific color
    className: `map-pin numbered-icon ${colorClass}`,
    // HTML structure for pin shape (head + tail)
    html: `
      <div class="pin-head">
        <span class="number">${number}</span>
      </div>
      <div class="pin-tail"></div>
    `,
    // Adjust iconSize to roughly contain the pin shape
    // Width can be smaller, height needs to accommodate head + tail
    iconSize: [30, 42], // Example size, adjust as needed
    // Anchor point should be the tip of the pin's tail (bottom center)
    iconAnchor: [15, 42], // X = half of width, Y = full height
    // Popup anchor relative to iconAnchor (usually above the pin head)
    popupAnchor: [0, -38] // Adjust Y based on pin head height
  });
};
// --- End Icon Function ---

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

// Updated Marker Component
const Marker = ({ location, index, totalLocations }) => {
  console.log("Rendering marker for location:", location, "Index:", index, "Total:", totalLocations);
  
  if (!location || 
      (!location.coordinates && (location.latitude === undefined || location.longitude === undefined))) {
    console.warn("Invalid location data for marker:", location);
    return null;
  }

  let position;
  if (location.latitude !== undefined && location.longitude !== undefined) {
    position = [location.latitude, location.longitude];
  } else if (location.coordinates) {
    position = [location.coordinates[1], location.coordinates[0]];
  }
  
  console.log("Marker position:", position);

  // Determine icon color class
  let iconColorClass = 'icon-default';
  if (index === 0) {
    iconColorClass = 'icon-red'; // First marker
  } else if (totalLocations > 1 && index === totalLocations - 1) {
    iconColorClass = 'icon-green'; // Last marker (only if more than one)
  }

  // Create the specific icon for this marker
  const markerIcon = createNumberedIcon(index + 1, iconColorClass);

  return (
    <LeafletMarker position={position} icon={markerIcon}>
      <Popup>
        <div>
          <h3>{index + 1}. {location.address || location.place_name || "Unnamed Location"}</h3>
          {location.city && <p>City: {location.city}</p>}
          {location.country && <p>Country: {location.country}</p>}
        </div>
      </Popup>
    </LeafletMarker>
  );
};

const COMPONENT_NAME = 'TripMap';

const getLatLng = (location) => {
  if (location.latitude !== undefined && location.longitude !== undefined) {
    return [location.latitude, location.longitude];
  } else if (location.coordinates && location.coordinates.length === 2) {
    return [location.coordinates[1], location.coordinates[0]];
  }
  return null;
};

function ManualRouteLayer({ locations, mapboxAccessToken, extraPoints = [] }) {
  const map = useMap();
  const [routeCoordinates, setRouteCoordinates] = useState([]);
  const [isRouteLoading, setIsRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState(null);

  useEffect(() => {
    setRouteCoordinates([]);
    setRouteError(null);
    if (!mapboxAccessToken || !locations || locations.length < 2) return;
    const validWaypoints = locations.map(getLatLng).filter(pos => pos !== null);
    if (validWaypoints.length < 2) return;
    const waypointsString = validWaypoints.map(pos => `${pos[1]},${pos[0]}`).join(';');
    const apiUrl = `https://api.mapbox.com/directions/v5/mapbox/driving/${waypointsString}?geometries=polyline6&overview=full&access_token=${mapboxAccessToken}`;
    setIsRouteLoading(true);
    logger.info(COMPONENT_NAME, 'Fetching route from Mapbox API...');
    fetch(apiUrl)
      .then(response => response.ok ? response.json() : response.json().then(err => { throw new Error(err.message || `HTTP error ${response.status}`) }))
      .then(data => {
        if (data.routes && data.routes.length > 0) {
          const geometry = data.routes[0].geometry;
          const decodedCoords = polylineUtil.decode(geometry, 6);
          logger.info(COMPONENT_NAME, `Route found, ${decodedCoords.length} points.`);
          setRouteCoordinates(decodedCoords);
        } else {
          setRouteError('No route found.');
        }
      })
      .catch(error => {
        logger.error(COMPONENT_NAME, 'Error fetching Mapbox route:', error);
        setRouteError(`Failed to fetch route: ${error.message}`);
      })
      .finally(() => setIsRouteLoading(false));
  }, [locations, mapboxAccessToken]);

  // Zooms the map to show every pin, the driving route and every flight
  const fitToContent = useCallback(() => {
    if (!map) return;
    const bounds = L.latLngBounds();
    let hasPoints = false;
    locations.forEach(loc => { const pos = getLatLng(loc); if (pos) { bounds.extend(pos); hasPoints = true; } });
    if (routeCoordinates.length > 0) { routeCoordinates.forEach(coord => bounds.extend(coord)); hasPoints = true; }
    // Include both ends of every flight so the whole flight path is visible
    extraPoints.forEach(point => { bounds.extend(point); hasPoints = true; });
    if (hasPoints && bounds.isValid() && (locations.length > 1 || extraPoints.length > 0)) { map.fitBounds(bounds, { padding: [50, 50] }); }
    else if (locations.length === 1) { const pos = getLatLng(locations[0]); if (pos) map.setView(pos, 13); }
  }, [locations, routeCoordinates, extraPoints, map]);

  useEffect(() => { fitToContent(); }, [fitToContent]);

  // The map can be created inside a hidden tab, where it has no size and
  // zooms wrongly. Re-measure and refit whenever it is shown or resized.
  useEffect(() => {
    if (!map || typeof ResizeObserver === 'undefined') return undefined;
    const container = map.getContainer();
    let lastSize = '';
    const observer = new ResizeObserver(() => {
      const size = `${container.clientWidth}x${container.clientHeight}`;
      if (size === lastSize || container.clientWidth === 0) return;
      lastSize = size;
      map.invalidateSize();
      fitToContent();
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [map, fitToContent]);

  return (
    <>
      {isRouteLoading && <div className="route-loading" style={{ position: 'absolute', top: 10, left: 10, background: 'white', padding: '5px', zIndex: 1000 }}>Calculating route...</div>}
      {routeError && <div className="route-error" style={{ position: 'absolute', top: 10, left: 10, background: 'rgba(255,0,0,0.7)', color: 'white', padding: '5px', zIndex: 1000 }}>Error: {routeError}</div>}
      {routeCoordinates.length > 0 && (
        <Polyline
          pathOptions={{ color: '#007bff', weight: 5, opacity: 0.8 }}
          positions={routeCoordinates}
        />
      )}
    </>
  );
}

// Updated TripMapWrapper
function TripMapWrapper({ locations = [], mapboxAccessToken, flights = [] }) {
  const flightRoutes = useFlightRoutes(flights, mapboxAccessToken);
  const flightPoints = useMemo(
    () => flightRoutes.flatMap((route) => [route.from, route.to]),
    [flightRoutes]
  );
  const [center, setCenter] = useState([51.505, -0.09]);
  const [zoom, setZoom] = useState(4);

  useEffect(() => {
    if (locations && locations.length > 0) {
      const firstValid = locations.map(getLatLng).find(pos => pos !== null);
      if (firstValid) {
        setCenter(firstValid);
        setZoom(10);
      }
    } else {
      setCenter([51.505, -0.09]);
      setZoom(4);
    }
  }, [locations]);

  return (
    <MapContainer
      center={center}
      zoom={zoom}
      style={{ height: '100%', width: '100%' }}
      scrollWheelZoom={true}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &amp; <a href="https://www.mapbox.com/">Mapbox</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      {locations.map((location, index) => {
        const position = getLatLng(location);
        return position ? (
          <Marker
            key={location.location_id || `location-${index}`}
            location={location}
            index={index}
            totalLocations={locations.length}
          />
        ) : null;
      })}

      <ManualRouteLayer locations={locations} mapboxAccessToken={mapboxAccessToken} extraPoints={flightPoints} />
      <FlightPaths routes={flightRoutes} />
    </MapContainer>
  );
}

export default TripMapWrapper;