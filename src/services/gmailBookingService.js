import { parseBookingEmail } from '../utils/bookingParser';

const GMAIL_API = 'https://gmail.googleapis.com/gmail/v1/users/me';

export const SEARCH_CATEGORIES = [
  {
    id: 'stays',
    label: 'Stays',
    description: 'Hotels, apartments, hostels & resorts',
    query: [
      'subject:(hotel confirmation)',
      'subject:(accommodation)',
      'subject:(check-in)',
      'subject:(reservation confirmed)',
      'subject:(your stay)',
      'from:(booking.com OR airbnb OR expedia OR hotels.com OR agoda OR hostelworld)',
    ].join(' OR '),
  },
  {
    id: 'transit',
    label: 'Flights & Trains',
    description: 'Flights, trains, buses, ferries & car hire',
    query: [
      'subject:(flight confirmation)',
      'subject:(boarding pass)',
      'subject:(e-ticket)',
      'subject:(train)',
      'subject:(rail)',
      'subject:(itinerary)',
      'subject:(car rental)',
      'from:(trenitalia OR italotreno OR sncf OR eurostar OR bahn OR renfe OR trainline OR omio)',
    ].join(' OR '),
  },
  {
    id: 'activities',
    label: 'Tours & Activities',
    description: 'Guided tours, experiences & tickets',
    query: [
      'subject:(tour)',
      'subject:(booking confirmation)',
      'subject:(tickets)',
      'subject:(experience)',
      'from:(getyourguide OR viator OR klook OR tiqets OR musement)',
    ].join(' OR '),
  },
];

const ALL_CATEGORY_IDS = SEARCH_CATEGORIES.map((c) => c.id);

async function gmailRequest(path, token) {
  const res = await fetch(`${GMAIL_API}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error?.message || `Gmail API error: ${res.status}`);
  }
  return res.json();
}

export async function fetchBookingEmails(accessToken, selectedCategoryIds = ALL_CATEGORY_IDS) {
  const categories = SEARCH_CATEGORIES.filter((c) => selectedCategoryIds.includes(c.id));
  if (!categories.length) return [];

  const combinedQuery = `newer_than:1y (${categories.map((c) => `(${c.query})`).join(' OR ')})`;
  const q = encodeURIComponent(combinedQuery);
  const list = await gmailRequest(`/messages?q=${q}&maxResults=50`, accessToken);

  if (!list.messages?.length) return [];

  // Fetch full message content in small batches to avoid rate limits
  const ids = list.messages.map(({ id }) => id);
  const BATCH = 3;
  const messages = [];
  for (let i = 0; i < ids.length; i += BATCH) {
    const batch = ids.slice(i, i + BATCH);
    const results = await Promise.all(
      batch.map((id) => gmailRequest(`/messages/${id}?format=full`, accessToken))
    );
    messages.push(...results);
    if (i + BATCH < ids.length) {
      await new Promise((r) => setTimeout(r, 300));
    }
  }

  return messages.map(emailFromGmailMessage).map(parseBookingEmail).filter(Boolean);
}

function decodeBase64Url(str) {
  try {
    const binary = atob(str.replace(/-/g, '+').replace(/_/g, '/'));
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    return new TextDecoder('utf-8').decode(bytes);
  } catch {
    return '';
  }
}

function stripHtml(html) {
  return html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(?:p|div|td|tr|li|h[1-6]|section)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#\d+;/g, '')
    .replace(/&[a-z]+;/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

function extractBodyText(payload) {
  if (!payload) return '';

  function findData(parts, mimeType) {
    if (!parts) return null;
    for (const part of parts) {
      if (part.mimeType === mimeType && part.body?.data) return part.body.data;
      if (part.parts) {
        const found = findData(part.parts, mimeType);
        if (found) return found;
      }
    }
    return null;
  }

  const plainData =
    findData(payload.parts, 'text/plain') ||
    (payload.mimeType === 'text/plain' ? payload.body?.data : null);
  if (plainData) return decodeBase64Url(plainData);

  const htmlData =
    findData(payload.parts, 'text/html') ||
    (payload.mimeType === 'text/html' ? payload.body?.data : null);
  if (htmlData) return stripHtml(decodeBase64Url(htmlData));

  return '';
}

/** Converts a Gmail API message into the plain email shape the parser reads. */
export function emailFromGmailMessage(msg) {
  const headers = msg.payload?.headers || [];
  const get = (name) => headers.find((h) => h.name.toLowerCase() === name.toLowerCase())?.value || '';
  return {
    id: msg.id,
    subject: get('Subject'),
    from: get('From'),
    snippet: msg.snippet || '',
    bodyText: extractBodyText(msg.payload),
  };
}

/**
 * Finds a place on the map. With `citiesOnly`, only towns and cities match:
 * use it for stations and airports, which otherwise match similarly named
 * streets in other cities.
 */
export async function geocodeLocation(locationName, mapboxToken, { citiesOnly = false } = {}) {
  if (!locationName?.trim()) return null;
  const types = citiesOnly ? 'place' : 'address,poi,place,locality,country';
  const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(
    locationName
  )}.json?access_token=${mapboxToken}&limit=1&language=en&types=${types}`;
  const res = await fetch(url);
  if (!res.ok) return null;
  const data = await res.json();
  const feature = data.features?.[0];
  if (!feature) return null;
  // For a street address or landmark, name the pin after its city
  // ("place"), not its neighbourhood ("locality")
  const isPlace = feature.place_type?.some((t) => ['place', 'country'].includes(t));
  const contextCity = feature.context?.find((c) => c.id.startsWith('place.'))?.text;
  return {
    place_name: feature.place_name,
    city: (isPlace ? feature.text : contextCity || feature.text) || locationName,
    address: feature.place_name,
    coordinates: feature.geometry.coordinates,
  };
}
