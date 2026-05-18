import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const features = [
  { icon: '🗺️', title: 'Discover Places', desc: 'Browse thousands of destinations worldwide.' },
  { icon: '📅', title: 'Easy Planning', desc: 'Create and organize your perfect itinerary.' },
  { icon: '💰', title: 'Budget Friendly', desc: 'Track expenses and find deals within your budget.' },
];

const destinations = [
  { city: 'Paris, France', desc: 'The city of lights and romance' },
  { city: 'Tokyo, Japan', desc: 'Where tradition meets futuristic innovation' },
  { city: 'New York, USA', desc: 'The city that never sleeps' },
];

function HomePage() {
  return (
    <div>
      {/* Hero */}
      <section className="bg-gradient-to-br from-primary to-primary/70 text-primary-foreground py-32 px-4 text-center">
        <div className="max-w-3xl mx-auto">
          <h1 className="text-5xl font-bold mb-6 tracking-tight">Plan Your Perfect Trip</h1>
          <p className="text-xl mb-10 opacity-90">Discover amazing destinations and create memorable experiences</p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link to="/explore">
              <Button size="lg" variant="secondary">Explore Destinations</Button>
            </Link>
            <Link to="/plan">
              <Button size="lg" variant="outline"
                className="text-primary-foreground border-primary-foreground hover:bg-primary-foreground hover:text-primary">
                Plan a Trip
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 px-4 bg-muted/30">
        <div className="max-w-5xl mx-auto text-center">
          <h2 className="text-3xl font-bold mb-12">Why Choose Trip Planner?</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {features.map((f) => (
              <Card key={f.title}>
                <CardHeader>
                  <div className="text-5xl mb-2">{f.icon}</div>
                  <CardTitle>{f.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription>{f.desc}</CardDescription>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Popular Destinations */}
      <section className="py-20 px-4">
        <div className="max-w-5xl mx-auto text-center">
          <h2 className="text-3xl font-bold mb-12">Popular Destinations</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
            {destinations.map((d) => (
              <Card key={d.city} className="overflow-hidden hover:-translate-y-1 transition-transform">
                <div className="h-48 bg-muted" />
                <CardHeader>
                  <CardTitle className="text-lg">{d.city}</CardTitle>
                  <CardDescription>{d.desc}</CardDescription>
                </CardHeader>
              </Card>
            ))}
          </div>
          <Link to="/explore">
            <Button variant="ghost">See More Destinations →</Button>
          </Link>
        </div>
      </section>
    </div>
  );
}

export default HomePage;