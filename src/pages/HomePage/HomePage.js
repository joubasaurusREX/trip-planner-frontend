import React from 'react';
import { Link } from 'react-router-dom';
import './HomePage.css';

function HomePage() {
  return (
    <div className="home-page">
      <section className="hero-section">
        <div className="hero-content">
          <h1>Plan Your Perfect Trip</h1>
          <p>Discover amazing destinations and create memorable experiences</p>
          <div className="hero-buttons">
            <Link to="/explore" className="btn btn-primary">Explore Destinations</Link>
            <Link to="/plan" className="btn btn-secondary">Plan a Trip</Link>
          </div>
        </div>
      </section>
      
      <section className="features-section">
        <h2>Why Choose Trip Planner?</h2>
        <div className="features-container">
          <div className="feature-card">
            <div className="feature-icon">🗺️</div>
            <h3>Discover Places</h3>
            <p>Browse thousands of destinations worldwide.</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">📅</div>
            <h3>Easy Planning</h3>
            <p>Create and organize your perfect itinerary.</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">💰</div>
            <h3>Budget Friendly</h3>
            <p>Track expenses and find deals within your budget.</p>
          </div>
        </div>
      </section>
      
      <section className="popular-destinations">
        <h2>Popular Destinations</h2>
        <div className="destinations-grid">
          {/* These would be components with actual data in a real app */}
          <div className="destination-card">
            <div className="destination-image" style={{backgroundImage: "url('https://via.placeholder.com/300x200')"}}></div>
            <h3>Paris, France</h3>
            <p>The city of lights and romance</p>
          </div>
          <div className="destination-card">
            <div className="destination-image" style={{backgroundImage: "url('https://via.placeholder.com/300x200')"}}></div>
            <h3>Tokyo, Japan</h3>
            <p>Where tradition meets futuristic innovation</p>
          </div>
          <div className="destination-card">
            <div className="destination-image" style={{backgroundImage: "url('https://via.placeholder.com/300x200')"}}></div>
            <h3>New York, USA</h3>
            <p>The city that never sleeps</p>
          </div>
        </div>
        <div className="see-more">
          <Link to="/explore" className="btn btn-text">See More Destinations</Link>
        </div>
      </section>
    </div>
  );
}

export default HomePage;