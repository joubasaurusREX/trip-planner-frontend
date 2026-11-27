import React from 'react';
import { AlertTriangle, BedDouble, Mail, MapPin, Ticket, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { BOOKING_TYPE_ICONS } from '../ImportBookingsModal/ImportBookingsModal';

const TYPE_LABELS = {
  flight: ['Flight', 'Flights'],
  train: ['Train', 'Trains'],
  stay: ['Stay', 'Stays'],
  tour: ['Tour', 'Tours'],
  car: ['Car hire', 'Car hire'],
  other: ['Other', 'Other'],
};

function addDays(isoDate, days) {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function dayLabel(isoDate) {
  return new Date(`${isoDate}T00:00:00`).toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

const shortTime = (t) => (t ? t.slice(0, 5) : null);

/** Splits bookings into timeline entries: a stay becomes a check-in and a check-out. */
function buildEntries(bookings) {
  const entries = [];
  for (const b of bookings) {
    if (!b.start_date) continue;
    if (b.type === 'stay') {
      entries.push({ key: `${b.booking_id}-in`, date: b.start_date, time: shortTime(b.start_time), booking: b, label: `Check in · ${b.title}` });
      if (b.end_date && b.end_date !== b.start_date) {
        entries.push({ key: `${b.booking_id}-out`, date: b.end_date, time: shortTime(b.end_time), booking: b, label: `Check out · ${b.title}` });
      }
    } else {
      const arrives = b.end_time && (b.type === 'flight' || b.type === 'train')
        ? `arrives ${b.end_date && b.end_date !== b.start_date ? `${dayLabel(b.end_date)} ` : ''}${shortTime(b.end_time)}`
        : null;
      entries.push({ key: b.booking_id, date: b.start_date, time: shortTime(b.start_time), booking: b, label: b.title, detail: arrives });
    }
  }
  return entries.sort((a, b) => a.date.localeCompare(b.date) || (a.time || '').localeCompare(b.time || ''));
}

/** The stay covering the night of a given date, if any. */
function stayForNight(stays, isoDate) {
  return stays.find((s) => s.start_date <= isoDate && (s.end_date || addDays(s.start_date, 1)) > isoDate);
}

function Entry({ entry, onDelete }) {
  const { booking } = entry;
  const Icon = BOOKING_TYPE_ICONS[booking.type] || Ticket;
  const place = booking.type === 'flight' || booking.type === 'train' ? null : booking.location_name;
  return (
    <li className="group flex items-start gap-3 py-2">
      <span className="w-12 shrink-0 text-xs tabular-nums text-muted-foreground pt-0.5">
        {entry.time || '—'}
      </span>
      <Icon className="size-4 shrink-0 mt-0.5 text-muted-foreground" />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium leading-snug">{entry.label}</p>
        <p className="text-xs text-muted-foreground">
          {[entry.detail, booking.provider, booking.reference && `Ref ${booking.reference}`]
            .filter(Boolean)
            .join(' · ')}
        </p>
        {place && (
          <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
            <MapPin className="size-3 shrink-0" />
            {place}
          </p>
        )}
      </div>
      <button
        type="button"
        onClick={() => onDelete(booking)}
        className="opacity-0 group-hover:opacity-100 focus:opacity-100 text-muted-foreground hover:text-destructive p-1"
        aria-label={`Remove ${booking.title}`}
      >
        <Trash2 className="size-3.5" />
      </button>
    </li>
  );
}

function Section({ title, subtitle, entries, onDelete, children }) {
  return (
    <section className="rounded-lg border">
      <header className="flex items-baseline justify-between gap-2 px-4 py-2.5 border-b bg-muted/30">
        <h3 className="text-sm font-semibold">{title}</h3>
        {subtitle && <span className="text-xs text-muted-foreground">{subtitle}</span>}
      </header>
      <div className="px-4">
        {entries.length > 0 && (
          <ul className="divide-y">
            {entries.map((e) => <Entry key={e.key} entry={e} onDelete={onDelete} />)}
          </ul>
        )}
        {children}
      </div>
    </section>
  );
}

/**
 * Day-by-day overview of everything booked for a trip, with nights that
 * have no stay flagged.
 */
export default function TripOverview({ trip, bookings, onDeleteBooking, onImportClick }) {
  const start = trip.start_date?.slice(0, 10);
  const end = trip.end_date?.slice(0, 10);

  if (!bookings.length) {
    return (
      <div className="flex flex-col items-center text-center gap-3 py-16 px-4">
        <Ticket className="size-8 text-muted-foreground" />
        <div>
          <p className="font-medium">Nothing booked yet</p>
          <p className="text-sm text-muted-foreground">
            Import your flight, train, stay and tour confirmations to see the whole trip here.
          </p>
        </div>
        <Button onClick={onImportClick}>
          <Mail className="size-4" />
          Import bookings from email
        </Button>
      </div>
    );
  }

  const handleDelete = (booking) => {
    if (window.confirm(`Remove "${booking.title}" from this trip?`)) {
      onDeleteBooking(booking).catch((err) => alert(`Failed to remove: ${err.message}`));
    }
  };

  const entries = buildEntries(bookings);
  const stays = bookings.filter((b) => b.type === 'stay' && b.start_date);
  const undated = bookings.filter((b) => !b.start_date);

  const days = [];
  if (start && end) {
    for (let d = start; d <= end; d = addDays(d, 1)) days.push(d);
  }
  const before = start ? entries.filter((e) => e.date < start) : [];
  const after = end ? entries.filter((e) => e.date > end) : [];
  // Every night of the trip except the last day (you leave that day)
  const nightsWithoutStay = days.slice(0, -1).filter((d) => !stayForNight(stays, d));

  const counts = bookings.reduce((acc, b) => ({ ...acc, [b.type]: (acc[b.type] || 0) + 1 }), {});

  return (
    <div className="max-w-3xl mx-auto w-full flex flex-col gap-4 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {Object.entries(counts).map(([type, n]) => {
            const Icon = BOOKING_TYPE_ICONS[type] || Ticket;
            const [one, many] = TYPE_LABELS[type] || TYPE_LABELS.other;
            return (
              <span key={type} className="inline-flex items-center gap-1.5 text-sm rounded-full border px-3 py-1">
                <Icon className="size-3.5 text-muted-foreground" />
                {n} {n === 1 ? one : many}
              </span>
            );
          })}
        </div>
        <Button variant="outline" size="sm" onClick={onImportClick}>
          <Mail className="size-4" />
          Import bookings
        </Button>
      </div>

      {nightsWithoutStay.length > 0 && (
        <div className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-900/20 dark:text-amber-200">
          <AlertTriangle className="size-4 shrink-0 mt-0.5" />
          <span>
            No stay booked for the night of {nightsWithoutStay.map(dayLabel).join(', ')}.
          </span>
        </div>
      )}

      {before.length > 0 && (
        <Section title="Before the trip" entries={before} onDelete={handleDelete} />
      )}

      {days.map((d, i) => {
        const dayEntries = entries.filter((e) => e.date === d);
        const stay = i < days.length - 1 ? stayForNight(stays, d) : null;
        const isCheckInDay = stay && stay.start_date === d;
        return (
          <Section
            key={d}
            title={`Day ${i + 1} · ${dayLabel(d)}`}
            subtitle={stay && !isCheckInDay ? `Staying at ${stay.title}` : null}
            entries={dayEntries}
            onDelete={handleDelete}
          >
            {dayEntries.length === 0 && (
              <p className="text-sm text-muted-foreground py-3 flex items-center gap-2">
                {stay ? (
                  <>
                    <BedDouble className="size-4" />
                    Free day · staying at {stay.title}
                  </>
                ) : (
                  'Nothing booked yet.'
                )}
              </p>
            )}
          </Section>
        );
      })}

      {after.length > 0 && (
        <Section title="After the trip" entries={after} onDelete={handleDelete} />
      )}

      {undated.length > 0 && (
        <Section
          title="No date found"
          entries={undated.map((b) => ({ key: b.booking_id, date: '', time: null, booking: b, label: b.title }))}
          onDelete={handleDelete}
        />
      )}
    </div>
  );
}
