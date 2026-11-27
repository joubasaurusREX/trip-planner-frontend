// Reads travel bookings (flights, trains, stays, tours, car hire) out of
// confirmation emails using pattern matching. Pure functions only: no
// network calls, so the same code runs for Gmail and for demo emails.

export const BOOKING_TYPES = ['flight', 'train', 'stay', 'tour', 'car', 'other'];

// Common IATA airport codes → city
export const IATA_CITIES = {
  CPT: 'Cape Town', JNB: 'Johannesburg', DUR: 'Durban', PLZ: 'Port Elizabeth',
  ELS: 'East London', GRJ: 'George', HLA: 'Lanseria',
  LHR: 'London', LGW: 'London', STN: 'London', LCY: 'London',
  CDG: 'Paris', ORY: 'Paris', AMS: 'Amsterdam', FRA: 'Frankfurt',
  MUC: 'Munich', BER: 'Berlin', VIE: 'Vienna', ZRH: 'Zurich',
  GVA: 'Geneva', MAD: 'Madrid', BCN: 'Barcelona', LIS: 'Lisbon',
  OPO: 'Porto', FCO: 'Rome', CIA: 'Rome', MXP: 'Milan', LIN: 'Milan',
  VCE: 'Venice', NAP: 'Naples', FLR: 'Florence', PSA: 'Pisa', BLQ: 'Bologna',
  ATH: 'Athens', IST: 'Istanbul', AYT: 'Antalya', SAW: 'Istanbul',
  DXB: 'Dubai', AUH: 'Abu Dhabi', DOH: 'Doha', KWI: 'Kuwait City',
  SIN: 'Singapore', BKK: 'Bangkok', DMK: 'Bangkok', HKG: 'Hong Kong',
  KUL: 'Kuala Lumpur', CGK: 'Jakarta', MNL: 'Manila', SGN: 'Ho Chi Minh City',
  HAN: 'Hanoi', NRT: 'Tokyo', HND: 'Tokyo', KIX: 'Osaka', ICN: 'Seoul',
  PEK: 'Beijing', PVG: 'Shanghai', CAN: 'Guangzhou',
  BOM: 'Mumbai', DEL: 'Delhi', BLR: 'Bangalore', MAA: 'Chennai',
  SYD: 'Sydney', MEL: 'Melbourne', BNE: 'Brisbane', PER: 'Perth',
  AKL: 'Auckland', CHC: 'Christchurch',
  JFK: 'New York', EWR: 'New York', LGA: 'New York', LAX: 'Los Angeles',
  ORD: 'Chicago', MIA: 'Miami', SFO: 'San Francisco', BOS: 'Boston',
  YYZ: 'Toronto', YVR: 'Vancouver', YUL: 'Montreal',
  GRU: 'São Paulo', GIG: 'Rio de Janeiro', EZE: 'Buenos Aires',
  SCL: 'Santiago', BOG: 'Bogotá', LIM: 'Lima', MEX: 'Mexico City',
  NBO: 'Nairobi', ADD: 'Addis Ababa', LOS: 'Lagos', ACC: 'Accra',
  CMN: 'Casablanca', CAI: 'Cairo', TUN: 'Tunis', ALG: 'Algiers',
  DKR: 'Dakar', ABJ: 'Abidjan', DAR: 'Dar es Salaam', EBB: 'Kampala',
  KGL: 'Kigali', HRE: 'Harare', LUN: 'Lusaka', WDH: 'Windhoek',
  GBE: 'Gaborone', MPM: 'Maputo',
};

// Keyword weights per booking type. Subject matches count triple.
const TYPE_KEYWORDS = {
  train: [
    /\btrains?\b/, /\brail\b/, /\btrenitalia\b/, /\bitalo\b/, /\bfreccia\w*/, /\bintercity\b/,
    /\beurostar\b/, /\bsncf\b/, /\btgv\b/, /\bouigo\b/, /\brenfe\b/, /\bdeutsche bahn\b/,
    /\bsbb\b/, /\bamtrak\b/, /\bcoach \d+\b/, /\bcarriage\b/, /\bplatform\b/, /\bstation\b/,
  ],
  flight: [
    /\bflights?\b/, /\bairlines?\b/, /\bairways\b/, /\bboarding pass\b/, /\bairport\b/,
    /\bryanair\b/, /\beasyjet\b/, /\bemirates\b/, /\blufthansa\b/, /\bklm\b/,
    /\bita airways\b/, /\bqatar\b/, /\bflysafair\b/, /\bairlink\b/, /\bbaggage\b/,
  ],
  tour: [
    /\btours?\b/, /\bguided?\b/, /\bgetyourguide\b/, /\bviator\b/, /\bklook\b/,
    /\btiqets\b/, /\bmusement\b/, /\bexcursion\b/, /\bexperience\b/, /\bactivity\b/,
    /\bmeeting point\b/, /\bmuseums?\b/, /\badmission\b/, /\bskip[- ]the[- ]line\b/,
  ],
  stay: [
    /\bhotel\b/, /\bcheck-?in\b/, /\bcheck-?out\b/, /\bbooking\.com\b/, /\bairbnb\b/,
    /\bhostel\b/, /\bapartment\b/, /\bresort\b/, /\bguest ?house\b/, /\baccommodation\b/,
    /\byour stay\b/, /\bnights?\b/, /\bproperty\b/, /\bhost\b/,
  ],
  car: [
    /\bcar rental\b/, /\bcar hire\b/, /\brental car\b/, /\bhertz\b/, /\bavis\b/,
    /\beuropcar\b/, /\bsixt\b/, /\bdrop-?off\b/,
  ],
};

// Words that show an email is about a real booking, not marketing.
const BOOKING_SIGNAL = /\b(confirm\w*|booking|booked|reservation|itinerary|e-?ticket|ticket|receipt|your (?:trip|stay|order))\b/i;

const MONTHS = {
  jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
  jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
};

const pad = (n) => String(n).padStart(2, '0');

function toIsoDate(year, monthIndex, day) {
  const y = Number(year);
  const d = Number(day);
  if (!y || monthIndex == null || monthIndex < 0 || monthIndex > 11 || d < 1 || d > 31) return null;
  const date = new Date(Date.UTC(y, monthIndex, d));
  if (date.getUTCMonth() !== monthIndex) return null; // e.g. 31 Feb
  return `${y}-${pad(monthIndex + 1)}-${pad(d)}`;
}

/** Finds the first date in a string. Returns "YYYY-MM-DD" or null. */
export function parseDate(text) {
  if (!text) return null;
  let m;
  // 2026-11-28
  if ((m = text.match(/\b(\d{4})-(\d{2})-(\d{2})\b/))) return toIsoDate(m[1], Number(m[2]) - 1, m[3]);
  // 28 Nov 2026 / 28 November, 2026
  if ((m = text.match(/\b(\d{1,2})(?:st|nd|rd|th)?\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?,?\s+(\d{4})\b/i))) {
    return toIsoDate(m[3], MONTHS[m[2].toLowerCase()], m[1]);
  }
  // Nov 28, 2026
  if ((m = text.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})\b/i))) {
    return toIsoDate(m[3], MONTHS[m[1].toLowerCase()], m[2]);
  }
  // 28/11/2026 or 28.11.2026 (day first, as used in Europe and South Africa)
  if ((m = text.match(/\b(\d{1,2})[/.](\d{1,2})[/.](\d{4})\b/))) {
    return toIsoDate(m[3], Number(m[2]) - 1, m[1]);
  }
  return null;
}

/** Finds the first time in a string. Returns "HH:MM" (24h) or null. */
export function parseTime(text) {
  if (!text) return null;
  let m;
  if ((m = text.match(/\b(\d{1,2})[:.](\d{2})\s*([ap])\.?m\.?\b/i))) {
    let h = Number(m[1]) % 12;
    if (m[3].toLowerCase() === 'p') h += 12;
    return `${pad(h)}:${m[2]}`;
  }
  if ((m = text.match(/\b(\d{1,2})\s*([ap])\.?m\.?\b/i))) {
    let h = Number(m[1]) % 12;
    if (m[2].toLowerCase() === 'p') h += 12;
    return `${pad(h)}:00`;
  }
  if ((m = text.match(/\b([01]?\d|2[0-3])[:h](\d{2})\b/))) return `${pad(m[1])}:${m[2]}`;
  return null;
}

/** Value after "Label:" on the same line, for the first label that is present. */
function getField(text, labels) {
  for (const label of labels) {
    const re = new RegExp(`(?:^|\\n)[ \\t]*${label}[ \\t]*[:\\-–][ \\t]*([^\\n]+)`, 'i');
    const m = text.match(re);
    if (m && m[1].trim()) return m[1].trim();
  }
  return null;
}

function scoreTypes(subject, text) {
  const s = subject.toLowerCase();
  const t = text.toLowerCase();
  let best = { type: null, score: 0 };
  for (const [type, patterns] of Object.entries(TYPE_KEYWORDS)) {
    let score = 0;
    for (const re of patterns) {
      if (re.test(s)) score += 3;
      if (re.test(t)) score += 1;
    }
    if (score > best.score) best = { type, score };
  }
  return best.type;
}

function findReference(text) {
  const re = /(?:booking|confirmation|reservation|order|ticket|pnr|reference)\s*(?:reference|ref\.?|number|no\.?|code|id|#)?\s*[:#]?\s*([A-Za-z0-9-]{5,16})\b/gi;
  let m;
  while ((m = re.exec(text))) {
    const candidate = m[1];
    // Must look like a code: has a digit, or is all capitals
    if (/\d/.test(candidate) || /^[A-Z-]+$/.test(candidate)) return candidate;
  }
  return null;
}

function cityFromPlace(place) {
  if (!place) return null;
  const code = place.match(/\b([A-Z]{3})\b/);
  if (code && IATA_CITIES[code[1]]) return IATA_CITIES[code[1]];
  return place.replace(/\s*\([^)]*\)\s*/g, ' ').trim();
}

function findRoute(subject, text) {
  const arrow = /([^\n→>:]{2,40}?)\s*(?:→|->|➔|➝)\s*([^\n,|]{2,40})/;
  const m = subject.match(arrow) || text.match(arrow);
  if (m) {
    const clean = (s) => s.replace(/^(?:.*\b(?:train|flight)\b:?\s*)/i, '').trim();
    return { from: clean(m[1]), to: m[2].trim() };
  }
  const iata = text.match(/\b([A-Z]{3})\s*(?:-|to)\s*([A-Z]{3})\b/);
  if (iata && IATA_CITIES[iata[1]] && IATA_CITIES[iata[2]]) return { from: iata[1], to: iata[2] };
  return null;
}

function senderName(from) {
  if (!from) return null;
  const named = from.match(/^\s*"?([^"<]+?)"?\s*</);
  if (named) return named[1].trim();
  const domain = from.match(/@([^.>\s]+)/);
  return domain ? domain[1].charAt(0).toUpperCase() + domain[1].slice(1) : null;
}

function stripSubjectPrefix(subject) {
  return subject
    .replace(/^(?:re|fwd?):\s*/i, '')
    .replace(/^(?:your\s+)?(?:booking|reservation|order|ticket)?\s*(?:is\s+)?(?:confirm(?:ed|ation))\s*[:\-–]?\s*/i, '')
    .replace(/^(?:booking|reservation)\s*[:\-–]\s*/i, '')
    .trim();
}

/**
 * Turns one email into a booking, or returns null if it isn't one.
 * @param {{id: string, subject: string, from: string, snippet?: string, bodyText?: string}} email
 */
export function parseBookingEmail(email) {
  const subject = email.subject || '';
  const body = (email.bodyText || '').slice(0, 6000);
  const text = `${subject}\n${email.snippet || ''}\n${body}`;

  const reference = findReference(text);
  // Marketing emails rarely have a booking reference or booking words in the subject
  if (!BOOKING_SIGNAL.test(subject) && !reference) return null;

  const type = scoreTypes(subject, text);
  if (!type) return null;

  const provider = senderName(email.from);
  const booking = {
    source_email_id: email.id,
    type,
    title: '',
    provider,
    reference,
    location_name: null,
    from_location: null,
    to_location: null,
    start_date: null,
    start_time: null,
    end_date: null,
    end_time: null,
    subject,
  };

  const startLabels = {
    stay: ['check-?in(?: date)?', 'arrival(?: date)?', 'from'],
    flight: ['depart(?:ure|s)(?: date)?', 'outbound', 'date'],
    train: ['depart(?:ure|s)(?: date)?', 'outbound', 'date', 'travel date'],
    tour: ['(?:tour|activity|experience|visit) date', 'date', 'when', 'starts?'],
    car: ['pick-?up(?: date)?', 'collection'],
  }[type] || ['date'];
  const endLabels = {
    stay: ['check-?out(?: date)?', 'departure(?: date)?', 'until'],
    flight: ['arriv(?:al|es)(?: date)?'],
    train: ['arriv(?:al|es)(?: date)?'],
    tour: ['ends?', 'end time'],
    car: ['drop-?off(?: date)?', 'return(?: date)?'],
  }[type] || [];

  // For stays, "from"/"until"/"departure" mean dates, not places
  const startRaw = getField(body, startLabels);
  const endRaw = getField(body, endLabels);
  booking.start_date = parseDate(startRaw);
  booking.start_time = parseTime(startRaw) || parseTime(getField(body, ['time', 'start time', 'check-?in time', 'departure time']) || '');
  booking.end_date = parseDate(endRaw);
  booking.end_time = parseTime(endRaw) || parseTime(getField(body, ['check-?out time', 'arrival time', 'end time']) || '');

  if (!booking.start_date) {
    // Fall back to the first date mentioned anywhere
    booking.start_date = parseDate(body) || parseDate(subject);
  }
  if (!booking.end_date && booking.end_time && (type === 'train' || type === 'flight')) {
    booking.end_date = booking.start_date;
  }

  if (type === 'train' || type === 'flight') {
    const fromField = getField(body, ['from', 'origin', 'departure station', 'departing from', 'departure airport']);
    const toField = getField(body, ['to', 'destination', 'arrival station', 'arriving at', 'arrival airport']);
    const route = findRoute(subject, body);
    const fromPlace = (fromField && !parseDate(fromField) ? fromField : null) || route?.from || null;
    const toPlace = (toField && !parseDate(toField) ? toField : null) || route?.to || null;
    booking.from_location = cityFromPlace(fromPlace);
    booking.to_location = cityFromPlace(toPlace);
    booking.location_name = booking.to_location;

    const number = type === 'flight'
      ? text.match(/\b(?:flight\s*(?:no\.?|number)?\s*:?\s*)?([A-Z]{2}\s?\d{2,4})\b/)
      : text.match(/\b((?:frecciarossa|frecciargento|italo|intercity|tgv|ice|eurostar)\s*\d{2,5})\b/i);
    const label = type === 'flight' ? 'Flight' : 'Train';
    const route2 = booking.from_location && booking.to_location
      ? `${booking.from_location} → ${booking.to_location}`
      : booking.to_location || '';
    booking.title = [label, number ? number[1].replace(/\s+/g, ' ') : null, route2].filter(Boolean).join(' · ');
  } else if (type === 'stay') {
    const name = getField(body, ['property', 'hotel', 'property name', 'accommodation', 'listing']);
    const address = getField(body, ['address', 'location']);
    booking.location_name = address || name;
    booking.title = name || stripSubjectPrefix(subject) || 'Stay';
  } else if (type === 'tour') {
    const name = getField(body, ['tour', 'activity', 'experience', 'product', 'tour name', 'activity name']);
    const meeting = getField(body, ['meeting point', 'meet(?:ing)? at', 'location', 'address', 'venue']);
    booking.location_name = meeting;
    booking.title = name || stripSubjectPrefix(subject) || 'Tour';
  } else if (type === 'car') {
    const pickup = getField(body, ['pick-?up location', 'pick-?up', 'location']);
    booking.location_name = pickup;
    booking.title = `Car hire${provider ? ` · ${provider}` : ''}`;
  }

  if (!booking.title) booking.title = stripSubjectPrefix(subject) || 'Booking';
  return booking;
}

function addDays(isoDate, days) {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * True when a booking falls within the trip's dates. Allows one day either
 * side, for overnight flights and late check-outs.
 */
export function bookingMatchesTrip(booking, trip) {
  if (!booking?.start_date || !trip?.start_date || !trip?.end_date) return false;
  const tripStart = addDays(trip.start_date.slice(0, 10), -1);
  const tripEnd = addDays(trip.end_date.slice(0, 10), 1);
  const bStart = booking.start_date;
  const bEnd = booking.end_date && booking.end_date >= bStart ? booking.end_date : bStart;
  return bStart <= tripEnd && bEnd >= tripStart;
}

/** The place to pin on the map for a booking (a city or address), if any. */
export function mapPlaceForBooking(booking) {
  if (booking.type === 'flight' || booking.type === 'train') return booking.to_location;
  return booking.location_name;
}
