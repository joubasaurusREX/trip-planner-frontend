import { useEffect, useState } from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';
import { geocodeLocation } from '../../services/gmailBookingService';

const FLIGHT_COLOR = '#2563eb';
const LOOP_MS = 6000; // one trip along the path
const PAUSE_MS = 800; // rest at the destination before looping
const ARC_POINTS = 64;

// Lucide "plane" icon. Its nose points up and to the right (-45° on screen).
const PLANE_SVG = `
  <svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" viewBox="0 0 24 24"
       fill="${FLIGHT_COLOR}" stroke="white" stroke-width="1.5" stroke-linejoin="round">
    <path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>
  </svg>`;
const PLANE_NOSE_ANGLE = -45;

const geocodeCache = new Map();

async function cityLatLng(name, token) {
  const key = name.toLowerCase();
  if (!geocodeCache.has(key)) {
    geocodeCache.set(
      key,
      geocodeLocation(name, token, { citiesOnly: true }).then((geo) =>
        geo ? [geo.coordinates[1], geo.coordinates[0]] : null
      )
    );
  }
  return geocodeCache.get(key);
}

/**
 * Looks up both ends of each flight booking.
 * Returns [{ booking, from: [lat, lng], to: [lat, lng] }].
 */
export function useFlightRoutes(flights, mapboxToken) {
  const [routes, setRoutes] = useState([]);
  const signature = flights
    .map((f) => `${f.booking_id}:${f.from_location}>${f.to_location}`)
    .join('|');

  useEffect(() => {
    let cancelled = false;
    const usable = flights.filter((f) => f.from_location && f.to_location);
    if (!mapboxToken || usable.length === 0) {
      setRoutes([]);
      return undefined;
    }
    Promise.all(
      usable.map(async (booking) => {
        const [from, to] = await Promise.all([
          cityLatLng(booking.from_location, mapboxToken),
          cityLatLng(booking.to_location, mapboxToken),
        ]);
        return from && to ? { booking, from, to } : null;
      })
    ).then((found) => {
      if (!cancelled) setRoutes(found.filter(Boolean));
    });
    return () => { cancelled = true; };
    // signature captures every field we use from flights
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature, mapboxToken]);

  return routes;
}

/**
 * Points along a curved path between two places, bowed to one side like a
 * flight path on a flat map (a quadratic Bézier curve in lat/lng space).
 */
function arcPoints(from, to) {
  const [lat1, lng1] = from;
  const [lat2, lng2] = to;
  const dLat = lat2 - lat1;
  const dLng = lng2 - lng1;
  const bow = 0.25; // how far the curve bends, relative to the distance
  const control = [
    (lat1 + lat2) / 2 + dLng * bow,
    (lng1 + lng2) / 2 - dLat * bow,
  ];
  const points = [];
  for (let i = 0; i <= ARC_POINTS; i++) {
    const t = i / ARC_POINTS;
    const a = (1 - t) * (1 - t);
    const b = 2 * (1 - t) * t;
    const c = t * t;
    points.push([
      a * lat1 + b * control[0] + c * lat2,
      a * lng1 + b * control[1] + c * lng2,
    ]);
  }
  return points;
}

function formatFlight(booking) {
  const when = [booking.start_date, booking.start_time?.slice(0, 5)].filter(Boolean).join(' ');
  const lands = booking.end_time ? ` → lands ${booking.end_time.slice(0, 5)}` : '';
  return `<strong>${booking.title}</strong><br/>${when}${lands}${
    booking.reference ? `<br/>Ref ${booking.reference}` : ''
  }`;
}

/** Draws each flight as a dashed arc with a plane flying along it on a loop. */
export default function FlightPaths({ routes }) {
  const map = useMap();

  useEffect(() => {
    if (!routes.length) return undefined;
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const layers = [];
    const planes = [];

    for (const { booking, from, to } of routes) {
      const path = arcPoints(from, to);

      const line = L.polyline(path, {
        color: FLIGHT_COLOR,
        weight: 2.5,
        opacity: 0.85,
        dashArray: '6 8',
      }).bindPopup(formatFlight(booking));

      const origin = L.circleMarker(from, {
        radius: 5,
        color: 'white',
        weight: 2,
        fillColor: FLIGHT_COLOR,
        fillOpacity: 1,
      }).bindTooltip(booking.from_location, { direction: 'top', offset: [0, -4] });

      const plane = L.marker(path[0], {
        icon: L.divIcon({
          className: 'flight-plane-icon',
          html: `<div class="flight-plane">${PLANE_SVG}</div>`,
          iconSize: [26, 26],
          iconAnchor: [13, 13],
        }),
        interactive: false,
        keyboard: false,
      });

      layers.push(line, origin, plane);
      planes.push({ plane, path });
    }
    layers.forEach((layer) => layer.addTo(map));

    // Moves a plane to fraction t of its path, facing the way it is flying
    const placePlane = ({ plane, path }, t) => {
      const exact = t * (path.length - 1);
      const i = Math.min(Math.floor(exact), path.length - 2);
      const f = exact - i;
      const [aLat, aLng] = path[i];
      const [bLat, bLng] = path[i + 1];
      const pos = L.latLng(aLat + (bLat - aLat) * f, aLng + (bLng - aLng) * f);
      plane.setLatLng(pos);

      const p1 = map.latLngToLayerPoint(path[i]);
      const p2 = map.latLngToLayerPoint(path[i + 1]);
      const angle = (Math.atan2(p2.y - p1.y, p2.x - p1.x) * 180) / Math.PI;
      const el = plane.getElement()?.querySelector('.flight-plane');
      if (el) el.style.transform = `rotate(${angle - PLANE_NOSE_ANGLE}deg)`;
    };

    if (reduceMotion) {
      planes.forEach((p) => placePlane(p, 0.5));
      return () => layers.forEach((layer) => layer.remove());
    }

    let frame;
    const start = performance.now();
    const tick = (now) => {
      const elapsed = (now - start) % (LOOP_MS + PAUSE_MS);
      const t = Math.min(elapsed / LOOP_MS, 1);
      // Ease in and out, like taking off and landing
      const eased = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
      planes.forEach((p) => placePlane(p, eased));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      layers.forEach((layer) => layer.remove());
    };
  }, [routes, map]);

  return null;
}
