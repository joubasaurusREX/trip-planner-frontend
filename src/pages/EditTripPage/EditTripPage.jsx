import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Mail } from 'lucide-react';
import { useTripEditor } from '../../hooks/useTripEditor';
import TripMap from '../../components/Map/TripMap';
import LocationsList from '../../components/LocationsList/LocationsList';
import TripForm from '../../components/TripForm/TripForm';
import { ImportBookingsModal } from '../../components/ImportBookingsModal/ImportBookingsModal';
import TripOverview from '../../components/TripOverview/TripOverview';
import { getBookings, deleteBooking } from '../../services/bookingService';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';

function EditTripPage() {
  const { tripId } = useParams();
  const navigate = useNavigate();
  const mapboxToken = import.meta.env.VITE_MAPBOX_TOKEN;

  const {
    loading: hookLoading,
    error: hookError,
    tripData,
    locations: initialLocations,
    handleTripFormChange,
    handleSaveTrip,
    handleAddLocation: hookHandleAddLocation,
    handleDeleteLocation: hookHandleDeleteLocation,
  } = useTripEditor(tripId);

  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [bookings, setBookings] = useState([]);
  const [bookingsError, setBookingsError] = useState(null);

  useEffect(() => {
    if (!tripId) return;
    getBookings(tripId)
      .then(setBookings)
      .catch((err) => setBookingsError(err.message));
  }, [tripId]);

  const flights = useMemo(() => bookings.filter((b) => b.type === 'flight'), [bookings]);

  const handleBookingsAdded = (added) => {
    setBookings((prev) => [...prev, ...added]);
  };

  const handleDeleteBooking = async (booking) => {
    await deleteBooking(booking.booking_id);
    setBookings((prev) => prev.filter((b) => b.booking_id !== booking.booking_id));
  };

  useEffect(() => { setLoading(hookLoading); }, [hookLoading]);
  useEffect(() => { setError(hookError); }, [hookError]);

  useEffect(() => {
    if (initialLocations && initialLocations.length > 0 && locations.length === 0) {
      setLocations(initialLocations);
    } else if (!hookLoading && initialLocations && initialLocations.length === 0 && locations.length > 0) {
      setLocations([]);
    }
  }, [initialLocations, locations.length, hookLoading]);

  const handleAddLocation = async (locationData) => {
    const result = await hookHandleAddLocation(locationData);
    if (result) setLocations(prev => [...prev, locationData]);
  };

  const handleDeleteLocation = async (locationToDelete) => {
    const result = await hookHandleDeleteLocation(locationToDelete);
    if (result) setLocations(prev => prev.filter(loc => loc.location_id !== locationToDelete.location_id));
  };

  const handleLocationsReorder = (reordered) => setLocations(reordered);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const success = await handleSaveTrip();
    if (success) navigate('/my-trips');
  };

  const handleLocationDelete = (location) => {
    if (window.confirm(`Remove ${location.address || location.place_name || 'this location'}?`)) {
      handleDeleteLocation(location).catch(err => alert('Failed to delete: ' + err.message));
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
      Loading trip details…
    </div>
  );
  if (error) return (
    <div className="flex items-center justify-center h-full text-destructive text-sm">
      Error: {error}
    </div>
  );

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-2 border-b bg-background shrink-0">
        <Button variant="ghost" size="sm" onClick={() => navigate('/my-trips')}>
          <ArrowLeft className="size-4" />
          Back to Trips
        </Button>
        <div className="h-4 w-px bg-border" />
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span className="font-semibold text-foreground">{tripData.trip_name}</span>
          <span>•</span>
          <span>{new Date(tripData.start_date).toLocaleDateString()}</span>
          <span>–</span>
          <span>{new Date(tripData.end_date).toLocaleDateString()}</span>
        </div>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="overview" className="flex flex-col flex-1 min-h-0 gap-0">
        <div className="border-b px-4 shrink-0 bg-background">
          <TabsList variant="line" className="h-10 rounded-none bg-transparent p-0">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="destinations">Destinations</TabsTrigger>
            <TabsTrigger value="details">Trip Details</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="overview" className="flex-1 overflow-y-auto p-0 m-0">
          {bookingsError ? (
            <div className="p-6 text-sm text-destructive">Could not load bookings: {bookingsError}</div>
          ) : (
            <TripOverview
              trip={tripData}
              bookings={bookings}
              onDeleteBooking={handleDeleteBooking}
              onImportClick={() => setIsImportOpen(true)}
            />
          )}
        </TabsContent>

        <TabsContent value="destinations" className="flex flex-1 min-h-0 p-0 m-0">
          <div className="flex flex-col flex-1 min-h-0 lg:flex-row">
            {/* Sidebar */}
            <div className="lg:w-96 lg:shrink-0 border-r flex flex-col">
              <div className="px-4 py-2 border-b flex items-center justify-end shrink-0">
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-xs h-7 gap-1.5"
                  onClick={() => setIsImportOpen(true)}
                >
                  <Mail className="size-3.5" />
                  Import bookings
                </Button>
              </div>
              <div className="flex-1 overflow-y-auto p-4">
                <LocationsList
                  locations={locations}
                  onLocationDelete={handleLocationDelete}
                  onAddLocation={handleAddLocation}
                  onLocationsReorder={handleLocationsReorder}
                />
              </div>
            </div>
            {/* Map */}
            <div className="flex-1 min-h-[300px] lg:min-h-0">
              <TripMap
                locations={locations}
                mapboxAccessToken={mapboxToken}
                flights={flights}
              />
            </div>
          </div>
        </TabsContent>

        <TabsContent value="details" className="flex-1 overflow-y-auto p-6">
          <div className="max-w-lg">
            <TripForm
              tripData={tripData}
              onChange={handleTripFormChange}
              onSubmit={handleSubmit}
              onCancel={() => navigate('/my-trips')}
            />
          </div>
        </TabsContent>
      </Tabs>

      <ImportBookingsModal
        isOpen={isImportOpen}
        onClose={() => setIsImportOpen(false)}
        trip={{ trip_id: tripId, ...tripData }}
        locations={locations}
        onAddLocation={handleAddLocation}
        onBookingsAdded={handleBookingsAdded}
        mapboxToken={mapboxToken}
      />
    </div>
  );
}

export default EditTripPage;
