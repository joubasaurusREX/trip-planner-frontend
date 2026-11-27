// Demo-mode test scenarios: realistic (but fake) booking emails, built as
// Gmail API messages so they go through exactly the same decoding and
// parsing as real emails. Dates are set relative to the trip being
// edited, so the scenarios work for any trip.

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function shift(isoDate, days) {
  const d = new Date(`${isoDate.slice(0, 10)}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d;
}
const iso = (d) => d.toISOString().slice(0, 10);
// "Sat, 28 Nov 2026"
const fmtShort = (d) => `${DAY_NAMES[d.getUTCDay()]}, ${d.getUTCDate()} ${MONTH_SHORT[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
// "November 28, 2026"
const fmtUs = (d) => `${MONTH_LONG[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
// "28/11/2026"
const fmtNumeric = (d) => `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${d.getUTCFullYear()}`;

function toBase64Url(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  bytes.forEach((b) => { binary += String.fromCharCode(b); });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function gmailMessage({ id, subject, from, body, html = false }) {
  const mimeType = html ? 'text/html' : 'text/plain';
  return {
    id,
    snippet: body.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 120),
    payload: {
      mimeType: 'multipart/alternative',
      headers: [
        { name: 'Subject', value: subject },
        { name: 'From', value: from },
      ],
      parts: [{ mimeType, body: { data: toBase64Url(body) } }],
    },
  };
}

/**
 * Builds the demo scenarios for a trip.
 * Each scenario has the email plus what the import is expected to do with it.
 * @param {{start_date: string, end_date: string}} trip
 */
export function buildSampleScenarios(trip) {
  const day = (n) => shift(trip.start_date, n);

  return [
    {
      name: 'Overnight flight into Rome',
      checks: 'Flight read from an IATA route, departs the night before the trip starts',
      expected: { type: 'flight', start_date: iso(day(-1)), to_location: 'Rome', matches: true },
      message: gmailMessage({
        id: 'demo-flight-jnb-fco',
        subject: `Your e-ticket receipt – JNB → FCO – ${fmtShort(day(-1))}`,
        from: 'Emirates <do-not-reply@emirates.example>',
        body: [
          'Thank you for flying with us.',
          '',
          'Booking reference: EK7Q2M',
          'Flight number: EK 768 / EK 95',
          'From: Johannesburg (JNB)',
          'To: Rome Fiumicino (FCO)',
          `Departure: ${fmtShort(day(-1))} 22:10`,
          `Arrival: ${fmtShort(day(0))} 09:40`,
          'Baggage allowance: 30 kg',
        ].join('\n'),
      }),
    },
    {
      name: 'Hotel in Rome (HTML email)',
      checks: 'Stay read from an HTML email, with check-in and check-out dates and times',
      expected: { type: 'stay', start_date: iso(day(0)), end_date: iso(day(2)), matches: true },
      message: gmailMessage({
        id: 'demo-stay-rome',
        subject: 'Your booking is confirmed at Hotel Artemide',
        from: 'Booking.com <noreply@booking.example>',
        html: true,
        body: `<html><body>
          <h1>Your reservation is confirmed</h1>
          <table>
            <tr><td>Confirmation number: 4821937650</td></tr>
            <tr><td>Property: Hotel Artemide</td></tr>
            <tr><td>Address: Via Nazionale 22, 00184 Rome, Italy</td></tr>
            <tr><td>Check-in: ${fmtShort(day(0))} from 14:00</td></tr>
            <tr><td>Check-out: ${fmtShort(day(2))} until 11:00</td></tr>
            <tr><td>2 nights, 1 room, 2 adults</td></tr>
          </table>
        </body></html>`,
      }),
    },
    {
      name: 'Guided tour of the Vatican',
      checks: 'Tour with a meeting point and a start time, written in US date style',
      expected: { type: 'tour', start_date: iso(day(1)), start_time: '09:00', matches: true },
      message: gmailMessage({
        id: 'demo-tour-vatican',
        subject: 'Booking confirmation: Vatican Museums & Sistine Chapel Guided Tour',
        from: 'GetYourGuide <noreply@getyourguide.example>',
        body: [
          'Your booking is confirmed!',
          '',
          'Activity: Vatican Museums & Sistine Chapel Skip-the-Line Guided Tour',
          `Date: ${fmtUs(day(1))}`,
          'Time: 9:00 AM',
          'Meeting point: Piazza del Risorgimento, Rome',
          'Booking reference: GYG8KD42LM',
          'Your guide will hold a yellow umbrella.',
        ].join('\n'),
      }),
    },
    {
      name: 'Train from Rome to Florence',
      checks: 'Train with stations, numeric dates (DD/MM/YYYY) and departure/arrival times',
      expected: { type: 'train', start_date: iso(day(2)), start_time: '12:15', to_location: 'Firenze S.M.N.', matches: true },
      message: gmailMessage({
        id: 'demo-train-rome-florence',
        subject: 'Trenitalia – Your ticket purchase PNR X7KQ2P',
        from: 'Trenitalia <noreply@trenitalia.example>',
        body: [
          'Thank you for purchasing with Trenitalia.',
          '',
          'PNR: X7KQ2P',
          'Train: Frecciarossa 9519',
          'From: Roma Termini',
          'To: Firenze S.M.N.',
          `Departure: ${fmtNumeric(day(2))} 12:15`,
          `Arrival: ${fmtNumeric(day(2))} 13:51`,
          'Coach 6, Seat 8A',
        ].join('\n'),
      }),
    },
    {
      name: 'Apartment in Florence that runs past the trip',
      checks: 'Stay that starts during the trip but ends after it still counts as part of the trip',
      expected: { type: 'stay', start_date: iso(day(2)), end_date: iso(day(4)), matches: true },
      message: gmailMessage({
        id: 'demo-stay-florence',
        subject: `Reservation confirmed - Bright loft near the Duomo for ${fmtShort(day(2))}`,
        from: 'Airbnb <automated@airbnb.example>',
        body: [
          'Pack your bags! Your reservation is confirmed.',
          '',
          'Listing: Bright loft near the Duomo',
          'Address: Via dei Servi 12, 50122 Florence, Italy',
          `Check-in: ${fmtShort(day(2))} 15:00`,
          `Check-out: ${fmtShort(day(4))} 10:00`,
          'Confirmation code: HMQ4ZK8RTE',
        ].join('\n'),
      }),
    },
    {
      name: 'Tickets for a different trip',
      checks: 'A real booking months later is read correctly but not ticked for this trip',
      expected: { type: 'tour', start_date: iso(day(90)), matches: false },
      message: gmailMessage({
        id: 'demo-tour-other-trip',
        subject: 'Your tickets: Colosseum, Roman Forum & Palatine Hill',
        from: 'Tiqets <tickets@tiqets.example>',
        body: [
          'Here are your tickets.',
          '',
          'Order number: TQ-55120983',
          'Product: Colosseum, Roman Forum & Palatine Hill admission',
          `Date: ${fmtShort(day(90))}`,
          'Time: 11:30',
          'Location: Piazza del Colosseo 1, Rome',
        ].join('\n'),
      }),
    },
    {
      name: 'Marketing email',
      checks: 'A promotional email mentioning hotels is ignored, not imported',
      expected: { ignored: true },
      message: gmailMessage({
        id: 'demo-promo',
        subject: 'Black Friday: 30% off your next hotel 🏨',
        from: 'Hotels Deals <deals@hotels.example>',
        body: [
          'Dreaming of your next getaway?',
          'Save up to 30% on hotels in Rome, Paris and Barcelona.',
          'Offer ends Sunday. Unsubscribe at any time.',
        ].join('\n'),
      }),
    },
  ];
}

/**
 * Compares what the parser produced with what the scenario expected.
 * Returns a list of mismatch descriptions (empty when it passed).
 */
export function checkScenario(scenario, booking, matchesTrip) {
  const exp = scenario.expected;
  if (exp.ignored) return booking ? ['should have been ignored, but was read as a booking'] : [];
  if (!booking) return ['was not recognised as a booking'];

  const problems = [];
  for (const key of ['type', 'start_date', 'end_date', 'start_time', 'to_location']) {
    if (exp[key] !== undefined && booking[key] !== exp[key]) {
      problems.push(`${key.replace('_', ' ')}: expected ${exp[key]}, got ${booking[key] ?? 'nothing'}`);
    }
  }
  if (exp.matches !== undefined && exp.matches !== matchesTrip) {
    problems.push(exp.matches ? 'should match this trip, but did not' : 'should not match this trip, but did');
  }
  return problems;
}
