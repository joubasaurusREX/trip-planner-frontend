import React, { useState, useEffect } from 'react';
import { getUserTrips } from '../../services/tripService';
import { supabase } from '../../services/supabaseClient';
import { useNavigate, Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { CalendarDays, Plus } from 'lucide-react';

function MyTripsPage() {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchTrips = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) { navigate('/login'); return; }
        const userTrips = await getUserTrips();
        setTrips(userTrips);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchTrips();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') { setTrips([]); navigate('/login'); }
    });
    return () => subscription?.unsubscribe();
  }, [navigate]);

  if (loading) return (
    <div className="flex items-center justify-center min-h-64 text-muted-foreground">
      Loading trips…
    </div>
  );
  if (error) return <div className="p-8 text-center text-destructive">Error: {error}</div>;

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold">My Trips</h1>
        <Link to="/plan-trip">
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            New Trip
          </Button>
        </Link>
      </div>

      {trips.length === 0 ? (
        <Card className="text-center py-16">
          <CardContent>
            <p className="text-muted-foreground mb-4">No trips yet. Start planning your next adventure!</p>
            <Link to="/plan-trip">
              <Button>Create Your First Trip</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {trips.map((trip) => (
            <Card key={trip.trip_id} className="hover:-translate-y-1 transition-transform">
              <CardHeader>
                <CardTitle className="text-lg">{trip.trip_name}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <CalendarDays className="h-4 w-4" />
                  <span>
                    {new Date(trip.start_date).toLocaleDateString()} – {new Date(trip.end_date).toLocaleDateString()}
                  </span>
                </div>
              </CardContent>
              <CardFooter className="justify-end">
                <Button size="sm" onClick={() => navigate(`/edit-trip/${trip.trip_id}`)}>
                  Edit Trip
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default MyTripsPage;