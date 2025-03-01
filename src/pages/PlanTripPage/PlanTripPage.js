import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createTrip, shareTrip } from '../../services/tripService';
import './PlanTripPage.css';

function PlanTripPage() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    Trip_name: '',
    Start_Date: '',
    End_Date: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [sharedUsers, setSharedUsers] = useState([]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prevData => ({
      ...prevData,
      [name]: value
    }));
  };

  const handleAddUser = () => {
    const email = prompt('Enter email address to share with:');
    if (email && !sharedUsers.includes(email)) {
      setSharedUsers(prev => [...prev, email]);
    }
  };

  const handleRemoveUser = (emailToRemove) => {
    setSharedUsers(prev => prev.filter(email => email !== emailToRemove));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const trip = await createTrip(formData);
      
      // Share trip with added users
      if (sharedUsers.length > 0) {
        await Promise.all(
          sharedUsers.map(email => shareTrip(trip.Trip_Id, email))
        );
      }
      
      navigate('/my-trips');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="plan-trip-page">
      <h1>Plan Your Trip</h1>
      <div className="trip-form-container">
        {error && <div className="error-message">{error}</div>}
        <form onSubmit={handleSubmit} className="trip-form">
          <div className="form-group">
            <label htmlFor="Trip_name">Trip Name</label>
            <input
              type="text"
              id="Trip_name"
              name="Trip_name"
              value={formData.Trip_name}
              onChange={handleChange}
              required
              placeholder="Enter trip name"
            />
          </div>

          <div className="form-group">
            <label htmlFor="Start_Date">Start Date</label>
            <input
              type="date"
              id="Start_Date"
              name="Start_Date"
              value={formData.Start_Date}
              onChange={handleChange}
              required
              min={new Date().toISOString().split('T')[0]}
            />
          </div>

          <div className="form-group">
            <label htmlFor="End_Date">End Date</label>
            <input
              type="date"
              id="End_Date"
              name="End_Date"
              value={formData.End_Date}
              onChange={handleChange}
              required
              min={formData.Start_Date || new Date().toISOString().split('T')[0]}
            />
          </div>

          <div className="shared-users-section">
            <h3>Share with Others</h3>
            <button 
              type="button"
              onClick={handleAddUser}
              className="add-user-button"
            >
              Add User
            </button>
            {sharedUsers.length > 0 && (
              <ul className="shared-users-list">
                {sharedUsers.map(email => (
                  <li key={email}>
                    {email}
                    <button
                      type="button"
                      onClick={() => handleRemoveUser(email)}
                      className="remove-user-button"
                    >
                      ×
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <button 
            type="submit" 
            className="submit-button"
            disabled={loading}
          >
            {loading ? 'Creating Trip...' : 'Create Trip'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default PlanTripPage;