import React from 'react';
import { Link } from 'react-router-dom';
import { Separator } from '@/components/ui/separator';

function Footer() {
  return (
    <footer className="bg-background border-t mt-auto">
      <div className="max-w-7xl mx-auto px-4 py-10 grid grid-cols-1 md:grid-cols-3 gap-8">
        <div>
          <h3 className="font-bold text-lg mb-2">Trip Planner</h3>
          <p className="text-sm text-muted-foreground">Plan your dream vacation with ease.</p>
        </div>
        <div>
          <h4 className="font-semibold mb-3">Quick Links</h4>
          <ul className="space-y-1 text-sm text-muted-foreground">
            <li><Link to="/" className="hover:text-foreground transition-colors">Home</Link></li>
            <li><Link to="/explore" className="hover:text-foreground transition-colors">Explore</Link></li>
            <li><Link to="/plan" className="hover:text-foreground transition-colors">Plan Trip</Link></li>
            <li><Link to="/my-trips" className="hover:text-foreground transition-colors">My Trips</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-semibold mb-3">Contact</h4>
          <p className="text-sm text-muted-foreground">Email: info@tripplanner.com</p>
          <p className="text-sm text-muted-foreground">Phone: (123) 456-7890</p>
        </div>
      </div>
      <Separator />
      <div className="max-w-7xl mx-auto px-4 py-4 text-center text-xs text-muted-foreground">
        &copy; {new Date().getFullYear()} Trip Planner. All rights reserved.
      </div>
    </footer>
  );
}

export default Footer;