import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import {
  Mail,
  Plane,
  TrainFront,
  BedDouble,
  Compass,
  Car,
  Ticket,
  Loader2,
  CheckCircle2,
  XCircle,
  AlertCircle,
  MapPin,
  CalendarDays,
  FlaskConical,
} from 'lucide-react';
import { requestGmailAccessToken, revokeGmailAccess } from '@/services/googleAuthService';
import {
  fetchBookingEmails,
  emailFromGmailMessage,
  geocodeLocation,
  SEARCH_CATEGORIES,
} from '@/services/gmailBookingService';
import { addBookings, getImportedEmailIds } from '@/services/bookingService';
import { parseBookingEmail, bookingMatchesTrip, mapPlaceForBooking } from '@/utils/bookingParser';
import { buildSampleScenarios, checkScenario } from '@/data/sampleBookingEmails';

export const BOOKING_TYPE_ICONS = {
  flight: Plane,
  train: TrainFront,
  stay: BedDouble,
  tour: Compass,
  car: Car,
  other: Ticket,
};

const CATEGORY_ICONS = {
  stays: BedDouble,
  transit: TrainFront,
  activities: Compass,
};

function formatDate(isoDate) {
  if (!isoDate) return null;
  return new Date(`${isoDate}T00:00:00`).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

function formatWhen(booking) {
  const start = [formatDate(booking.start_date), booking.start_time].filter(Boolean).join(' ');
  const end = [formatDate(booking.end_date), booking.end_time].filter(Boolean).join(' ');
  if (!start) return null;
  return end && end !== start ? `${start} → ${end}` : start;
}

function BookingCard({ item, selected, onToggle }) {
  const { booking, matches, alreadyImported, scenarioProblems } = item;
  const Icon = BOOKING_TYPE_ICONS[booking.type] || Ticket;
  const when = formatWhen(booking);
  const place = booking.type === 'flight' || booking.type === 'train'
    ? [booking.from_location, booking.to_location].filter(Boolean).join(' → ')
    : booking.location_name;
  const disabled = alreadyImported;

  return (
    <div
      className={`rounded-lg border p-3 transition-colors ${
        disabled
          ? 'opacity-60'
          : selected
            ? 'border-primary bg-primary/5 cursor-pointer'
            : 'hover:bg-muted/50 cursor-pointer'
      }`}
      onClick={disabled ? undefined : onToggle}
    >
      <div className="flex items-start gap-2">
        <input
          type="checkbox"
          checked={selected}
          disabled={disabled}
          onChange={onToggle}
          onClick={(e) => e.stopPropagation()}
          className="mt-1 shrink-0 cursor-pointer"
          aria-label={`Import ${booking.title}`}
        />
        <Icon className="size-4 shrink-0 mt-0.5 text-muted-foreground" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium leading-snug">{booking.title}</p>
          <p className="text-xs text-muted-foreground truncate mb-1.5">
            {[booking.provider, booking.reference && `Ref ${booking.reference}`].filter(Boolean).join(' · ')}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {when ? (
              <span className="inline-flex items-center gap-1 text-xs bg-muted rounded-full px-2 py-0.5">
                <CalendarDays className="size-2.5" />
                {when}
              </span>
            ) : (
              <span className="text-xs text-muted-foreground/70 italic">No date found</span>
            )}
            {place && (
              <span className="inline-flex items-center gap-1 text-xs bg-muted rounded-full px-2 py-0.5">
                <MapPin className="size-2.5" />
                {place}
              </span>
            )}
            {alreadyImported ? (
              <span className="text-xs rounded-full px-2 py-0.5 bg-muted text-muted-foreground">
                Already in this trip
              </span>
            ) : matches ? (
              <span className="text-xs rounded-full px-2 py-0.5 bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300">
                Matches trip dates
              </span>
            ) : (
              <span className="text-xs rounded-full px-2 py-0.5 bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                Outside trip dates
              </span>
            )}
          </div>
          {scenarioProblems && scenarioProblems.length > 0 && (
            <p className="text-xs text-destructive mt-1.5">Test failed: {scenarioProblems.join('; ')}</p>
          )}
        </div>
      </div>
    </div>
  );
}

function ScenarioResults({ results }) {
  const passed = results.filter((r) => r.problems.length === 0).length;
  return (
    <div className="rounded-lg border p-3 flex flex-col gap-2">
      <p className="text-sm font-medium flex items-center gap-2">
        <FlaskConical className="size-4" />
        Test scenarios: {passed} of {results.length} passed
      </p>
      <ul className="flex flex-col gap-1.5">
        {results.map((r) => {
          const ok = r.problems.length === 0;
          return (
            <li key={r.name} className="flex items-start gap-2 text-xs">
              {ok ? (
                <CheckCircle2 className="size-3.5 shrink-0 mt-px text-green-600" />
              ) : (
                <XCircle className="size-3.5 shrink-0 mt-px text-destructive" />
              )}
              <span>
                <span className="font-medium">{r.name}</span>
                <span className="text-muted-foreground"> — {r.checks}</span>
                {!ok && <span className="block text-destructive">{r.problems.join('; ')}</span>}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/**
 * Finds booking emails (in Gmail, or sample ones in demo mode), matches them
 * to the trip by date, and saves the ones you confirm as trip bookings. Places
 * from new bookings are also pinned on the map.
 */
export function ImportBookingsModal({
  isOpen,
  onClose,
  trip,
  locations = [],
  onAddLocation,
  onBookingsAdded,
  mapboxToken,
}) {
  const [step, setStep] = useState('idle');
  const [items, setItems] = useState([]);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [selectedCategories, setSelectedCategories] = useState(
    new Set(SEARCH_CATEGORIES.map((c) => c.id))
  );
  const [scenarioResults, setScenarioResults] = useState(null);
  const [error, setError] = useState(null);
  const [summary, setSummary] = useState(null);

  const toggleCategory = (id) => {
    setSelectedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        if (next.size === 1) return prev; // keep at least one
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  // Turns parsed bookings into list items, pre-ticking the ones that match the trip.
  const showResults = async (bookings, problemsById = {}) => {
    const imported = await getImportedEmailIds(trip.trip_id);
    const nextItems = bookings
      .map((booking) => ({
        booking,
        matches: bookingMatchesTrip(booking, trip),
        alreadyImported: imported.has(booking.source_email_id),
        scenarioProblems: problemsById[booking.source_email_id],
      }))
      .sort((a, b) => Number(b.matches) - Number(a.matches)
        || (a.booking.start_date || '9999').localeCompare(b.booking.start_date || '9999'));

    setItems(nextItems);
    setSelectedIds(new Set(
      nextItems.filter((i) => i.matches && !i.alreadyImported).map((i) => i.booking.source_email_id)
    ));
    setStep('results');
  };

  const handleConnect = async () => {
    setError(null);
    setScenarioResults(null);
    setStep('loading');
    try {
      const token = await requestGmailAccessToken();
      setStep('scanning');
      const found = await fetchBookingEmails(token, [...selectedCategories]);
      await showResults(found);
    } catch (err) {
      setError(err.message);
      setStep('idle');
    }
  };

  const handleDemo = async () => {
    setError(null);
    setStep('scanning');
    try {
      const scenarios = buildSampleScenarios(trip);
      const results = [];
      const bookings = [];
      const problemsById = {};
      for (const scenario of scenarios) {
        const booking = parseBookingEmail(emailFromGmailMessage(scenario.message));
        const matches = booking ? bookingMatchesTrip(booking, trip) : false;
        const problems = checkScenario(scenario, booking, matches);
        results.push({ name: scenario.name, checks: scenario.checks, problems });
        if (booking) {
          bookings.push(booking);
          problemsById[booking.source_email_id] = problems;
        }
      }
      setScenarioResults(results);
      await showResults(bookings, problemsById);
    } catch (err) {
      setError(err.message);
      setStep('idle');
    }
  };

  const toggleSelect = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleAddSelected = async () => {
    const chosen = items
      .filter((i) => selectedIds.has(i.booking.source_email_id) && !i.alreadyImported)
      .map((i) => i.booking);

    setStep('adding');
    const problems = [];
    let saved = [];
    try {
      saved = await addBookings(trip.trip_id, chosen);
      onBookingsAdded?.(saved);
    } catch (err) {
      setError(`Could not save bookings: ${err.message}`);
      setStep('results');
      return;
    }

    // Pin each new place on the map once, skipping places already in the trip
    const knownPlaces = new Set(
      locations.map((l) => (l.city || l.location_name || '').toLowerCase()).filter(Boolean)
    );
    let pinned = 0;
    for (const booking of chosen) {
      const place = mapPlaceForBooking(booking);
      if (!place) continue;
      const isTransport = booking.type === 'flight' || booking.type === 'train';
      try {
        const geo = await geocodeLocation(place, mapboxToken, { citiesOnly: isTransport });
        if (!geo) throw new Error(`could not find "${place}" on the map`);
        const key = geo.city.toLowerCase();
        if (knownPlaces.has(key)) continue;
        knownPlaces.add(key);
        // You arrive somewhere when a flight or train lands, or when you check in
        const arrival = isTransport ? booking.end_date || booking.start_date : booking.start_date;
        await onAddLocation({
          ...geo,
          order_index: locations.length + pinned,
          arrival_date: arrival || null,
          departure_date: isTransport ? null : booking.end_date || booking.start_date || null,
        });
        pinned += 1;
      } catch (err) {
        problems.push(`${booking.title}: ${err.message}`);
      }
    }

    setSummary({ bookings: saved.length, pinned, problems });
    setStep('done');
  };

  const handleClose = () => {
    revokeGmailAccess();
    setStep('idle');
    setItems([]);
    setSelectedIds(new Set());
    setSelectedCategories(new Set(SEARCH_CATEGORIES.map((c) => c.id)));
    setScenarioResults(null);
    setError(null);
    setSummary(null);
    onClose();
  };

  const selectedCount = items.filter(
    (i) => selectedIds.has(i.booking.source_email_id) && !i.alreadyImported
  ).length;
  const matching = items.filter((i) => i.matches);
  const other = items.filter((i) => !i.matches);

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) handleClose(); }}>
      <DialogContent className="sm:max-w-lg max-h-[85vh] flex flex-col gap-0 p-0">
        <DialogHeader className="px-6 pt-6 pb-4 shrink-0">
          <DialogTitle className="flex items-center gap-2">
            <Mail className="size-4" />
            Import bookings from email
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 min-h-0 overflow-y-auto px-6">
          {/* IDLE */}
          {step === 'idle' && (
            <div className="flex flex-col gap-4 pb-2">
              <p className="text-sm text-muted-foreground">
                Scan your Gmail for flight, train, stay and tour confirmations. Bookings
                that fall within this trip&apos;s dates are ticked for you to confirm.
              </p>

              <div className="flex flex-col gap-2">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                  What to scan for
                </p>
                {SEARCH_CATEGORIES.map((cat) => {
                  const Icon = CATEGORY_ICONS[cat.id] || Ticket;
                  const active = selectedCategories.has(cat.id);
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => toggleCategory(cat.id)}
                      className={`flex items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors ${
                        active
                          ? 'border-primary bg-primary/5'
                          : 'border-border text-muted-foreground hover:bg-muted/50'
                      }`}
                    >
                      <Icon className={`size-4 shrink-0 ${active ? 'text-primary' : ''}`} />
                      <div className="flex-1 min-w-0">
                        <p className={`text-sm font-medium ${active ? '' : 'text-muted-foreground'}`}>
                          {cat.label}
                        </p>
                        <p className="text-xs text-muted-foreground">{cat.description}</p>
                      </div>
                      <div
                        className={`size-4 rounded border-2 shrink-0 transition-colors ${
                          active ? 'border-primary bg-primary' : 'border-muted-foreground/30'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>

              <div className="rounded-md bg-muted/50 border p-3 text-xs text-muted-foreground">
                <strong>Privacy:</strong> Read-only access. Emails are read in your browser;
                only the bookings you choose are saved to your trip.
              </div>

              <button
                type="button"
                onClick={handleDemo}
                className="flex items-center gap-3 rounded-lg border border-dashed px-3 py-2.5 text-left hover:bg-muted/50"
              >
                <FlaskConical className="size-4 shrink-0 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">Try with sample emails</p>
                  <p className="text-xs text-muted-foreground">
                    Runs 7 test scenarios (flight, hotel, tour, train, a booking for another
                    trip, and a marketing email) without connecting Gmail.
                  </p>
                </div>
              </button>

              {error && (
                <div className="flex items-start gap-2 text-sm text-destructive bg-destructive/10 rounded-md p-3">
                  <AlertCircle className="size-4 shrink-0 mt-0.5" />
                  {error}
                </div>
              )}
            </div>
          )}

          {/* LOADING / SCANNING */}
          {(step === 'loading' || step === 'scanning') && (
            <div className="flex flex-col items-center gap-3 py-10">
              <Loader2 className="size-8 animate-spin text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                {step === 'loading' ? 'Connecting to Gmail…' : 'Reading booking emails…'}
              </p>
            </div>
          )}

          {/* RESULTS */}
          {step === 'results' && (
            <div className="flex flex-col gap-3 pb-2">
              {scenarioResults && <ScenarioResults results={scenarioResults} />}
              {error && (
                <div className="flex items-start gap-2 text-sm text-destructive bg-destructive/10 rounded-md p-3">
                  <AlertCircle className="size-4 shrink-0 mt-0.5" />
                  {error}
                </div>
              )}
              {items.length === 0 ? (
                <div className="text-center py-10">
                  <p className="text-sm text-muted-foreground">No booking emails found.</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Only emails from the last year are scanned. Check that confirmations
                    aren&apos;t in spam.
                  </p>
                </div>
              ) : (
                <>
                  {matching.length > 0 && (
                    <>
                      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Matches this trip ({matching.length})
                      </p>
                      {matching.map((item) => (
                        <BookingCard
                          key={item.booking.source_email_id}
                          item={item}
                          selected={selectedIds.has(item.booking.source_email_id)}
                          onToggle={() => toggleSelect(item.booking.source_email_id)}
                        />
                      ))}
                    </>
                  )}
                  {other.length > 0 && (
                    <>
                      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mt-2">
                        Other bookings ({other.length})
                      </p>
                      {other.map((item) => (
                        <BookingCard
                          key={item.booking.source_email_id}
                          item={item}
                          selected={selectedIds.has(item.booking.source_email_id)}
                          onToggle={() => toggleSelect(item.booking.source_email_id)}
                        />
                      ))}
                    </>
                  )}
                </>
              )}
            </div>
          )}

          {/* ADDING */}
          {step === 'adding' && (
            <div className="flex flex-col items-center gap-3 py-10">
              <Loader2 className="size-8 animate-spin text-muted-foreground" />
              <p className="text-sm text-muted-foreground">Adding bookings to your trip…</p>
            </div>
          )}

          {/* DONE */}
          {step === 'done' && summary && (
            <div className="flex flex-col gap-4 pb-2">
              <div className="flex flex-col items-center gap-2 py-6 text-center">
                <CheckCircle2 className="size-8 text-green-500" />
                <p className="text-sm font-medium">
                  Added {summary.bookings} booking{summary.bookings !== 1 ? 's' : ''} to your trip
                </p>
                <p className="text-xs text-muted-foreground">
                  {summary.pinned} new place{summary.pinned !== 1 ? 's' : ''} pinned on the map.
                  See everything on the Overview tab.
                </p>
              </div>
              {summary.problems.length > 0 && (
                <div className="rounded-md bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900 dark:bg-amber-900/20 dark:border-amber-800 dark:text-amber-200 flex flex-col gap-1">
                  <strong className="mb-1">Saved, but not pinned on the map:</strong>
                  {summary.problems.map((p, i) => (
                    <span key={i}>• {p}</span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-between px-6 py-4 border-t shrink-0 mt-2">
          <Button variant="outline" onClick={handleClose}>
            {step === 'done' ? 'Close' : 'Cancel'}
          </Button>
          {step === 'idle' && (
            <Button onClick={handleConnect}>
              <Mail className="size-4" />
              Connect Gmail &amp; Scan
            </Button>
          )}
          {step === 'results' && items.length > 0 && (
            <Button onClick={handleAddSelected} disabled={selectedCount === 0}>
              Add {selectedCount > 0 ? `${selectedCount} ` : ''}to trip
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
