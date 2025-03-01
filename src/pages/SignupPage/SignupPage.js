import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import './SignupPage.css';
import { registerUser } from '../../services/authService';

function SignupPage() {
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value,
    });
    // Clear the error when user starts typing again
    if (errors[name]) {
      setErrors({
        ...errors,
        [name]: '',
      });
    }
  };

  const validateForm = () => {
    const newErrors = {};
    
    // Validate full name
    if (!formData.fullName) {
      newErrors.fullName = 'Full name is required';
    }
    
    // Validate email
    if (!formData.email) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Email is invalid';
    }
    
    // Validate password
    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters';
    } else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])/.test(formData.password)) {
      newErrors.password = 'Password must include uppercase, lowercase, and numbers';
    }
    
    // Validate password confirmation
    if (!formData.confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your password';
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (validateForm()) {
      setIsLoading(true);
      
      try {
        const data = await registerUser({
          name: formData.fullName,
          email: formData.email,
          password: formData.password,
        });
        
        if (data) {
          navigate('/login');
        }
      } catch (error) {
        console.error('Registration failed:', error);
        setErrors({
          general: error.message || 'Registration failed. Please try again.'
        });
      } finally {
        setIsLoading(false);
      }
    }
  };
  
  return (
    <div className="signup-page">
      <div className="signup-container">
        <div className="signup-form-section">
          <div className="signup-header">
            <h1>Create an Account</h1>
            <p>Join Trip Planner to start planning your next adventure</p>
          </div>
          
          {errors.general && <div className="error-message general">{errors.general}</div>}
          
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="fullName">Full Name</label>
              <input
                type="text"
                id="fullName"
                name="fullName"
                value={formData.fullName}
                onChange={handleChange}
                placeholder="Enter your full name"
                className={errors.fullName ? 'error' : ''}
              />
              {errors.fullName && <span className="error-message">{errors.fullName}</span>}
            </div>
            
            <div className="form-group">
              <label htmlFor="email">Email Address</label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="Enter your email"
                className={errors.email ? 'error' : ''}
              />
              {errors.email && <span className="error-message">{errors.email}</span>}
            </div>
            
            <div className="form-group">
              <label htmlFor="password">Password</label>
              <input
                type="password"
                id="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Create a password"
                className={errors.password ? 'error' : ''}
              />
              {errors.password && <span className="error-message">{errors.password}</span>}
              <small className="password-hint">
                Must be at least 8 characters with uppercase, lowercase, and numbers
              </small>
            </div>
            
            <div className="form-group">
              <label htmlFor="confirmPassword">Confirm Password</label>
              <input
                type="password"
                id="confirmPassword"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder="Confirm your password"
                className={errors.confirmPassword ? 'error' : ''}
              />
              {errors.confirmPassword && <span className="error-message">{errors.confirmPassword}</span>}
            </div>
            
            <div className="terms-agreement">
              <p>
                By creating an account, you agree to our <a href="/terms">Terms of Service</a> and <a href="/privacy">Privacy Policy</a>
              </p>
            </div>
            
            <button 
              type="submit" 
              className="signup-button" 
              disabled={isLoading}
            >
              {isLoading ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>
          
          <div className="signup-divider">
            <span>OR</span>
          </div>
          
          <div className="social-signup">
            <button className="social-button google">
              <i className="fab fa-google"></i>
              Sign up with Google
            </button>
            
            <button className="social-button facebook">
              <i className="fab fa-facebook-f"></i>
              Sign up with Facebook
            </button>
          </div>
          
          <div className="login-prompt">
            <p>Already have an account? <Link to="/login">Sign in</Link></p>
          </div>
        </div>
        
        <div className="signup-image-section">
          <div className="signup-overlay">
            <h2>Start Your Journey</h2>
            <p>Create unforgettable travel experiences with personalized itineraries</p>
            <div className="signup-features">
              <div className="signup-feature-item">
                <div className="feature-icon">✓</div>
                <p>Plan trips to amazing destinations</p>
              </div>
              <div className="signup-feature-item">
                <div className="feature-icon">✓</div>
                <p>Get personalized travel recommendations</p>
              </div>
              <div className="signup-feature-item">
                <div className="feature-icon">✓</div>
                <p>Save and share your itineraries</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default SignupPage;