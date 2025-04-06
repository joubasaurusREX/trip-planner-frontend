import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import logger from '../../utils/logger';
import './LoginPage.css';

const COMPONENT_NAME = 'LoginPage';

function LoginPage() {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [errors, setErrors] = useState({});
  const navigate = useNavigate();
  const { login, signInWithGoogle, loading } = useAuth();

  logger.info(COMPONENT_NAME, 'LoginPage rendered');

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
    if (!formData.email) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Email is invalid';
    }
    
    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (validateForm()) {
      try {
        // Call the login method from auth context
        const data = await login(formData.email, formData.password);
        
        // Store the session token and user data
        localStorage.setItem('token', data.session.access_token);
        localStorage.setItem('user', JSON.stringify(data.user));
        
        // Redirect to homepage or dashboard
        navigate('/');
      } catch (error) {
        console.error('Login failed:', error);
        setErrors({
          general: error.message || 'Invalid email or password. Please try again.'
        });
      }
    }
  };

  const handleGoogleLogin = async () => {
    try {
      logger.info(COMPONENT_NAME, 'Starting Google login process...');
      
      // Clear any previous errors
      setErrors({});
      
      const result = await signInWithGoogle();
      logger.info(COMPONENT_NAME, 'Google sign-in initiated, got result:', {
        hasUrl: !!result?.url,
        url: result?.url ? `${result.url.substring(0, 30)}...` : null
      });
      
      // The OAuth flow should handle the redirect automatically
      // Vercel logs should show this message before redirect
      logger.info(COMPONENT_NAME, 'Awaiting redirect to OAuth provider');
    } catch (error) {
      logger.error(COMPONENT_NAME, 'Google login failed:', error);
      setErrors({
        general: 'Failed to login with Google: ' + (error.message || 'Unknown error')
      });
    }
  };

  return (
    <div className="login-page">
      <div className="login-container">
        <div style={{display: 'none'}} data-testid="browser-info">
          {logger.info(COMPONENT_NAME, 'Browser info', {
            userAgent: navigator.userAgent,
            language: navigator.language,
            platform: navigator.platform,
            vendor: navigator.vendor
          })}
        </div>
        <div className="login-image-section">
          <div className="login-overlay">
            <h2>Explore the World</h2>
            <p>Plan your dream vacation with Trip Planner</p>
          </div>
        </div>
        
        <div className="login-form-section">
          <div className="login-header">
            <h1>Welcome Back</h1>
            <p>Log in to access your trip plans</p>
          </div>
          
          {errors.general && <div className="error-message general">{errors.general}</div>}
          
          <form onSubmit={handleSubmit}>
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
                placeholder="Enter your password"
                className={errors.password ? 'error' : ''}
              />
              {errors.password && <span className="error-message">{errors.password}</span>}
            </div>
            
            <div className="forgot-password">
              <Link to="/forgot-password">Forgot password?</Link>
            </div>
            
            <button 
              type="submit" 
              className="login-button" 
              disabled={loading}
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
          
          <div className="login-divider">
            <span>OR</span>
          </div>
          
          <div className="social-login">
            <button 
              className="social-button google"
              onClick={handleGoogleLogin}
              disabled={loading}
            >
              <i className="fab fa-google"></i>
              Sign in with Google
            </button>
            
            <button className="social-button facebook">
              <i className="fab fa-facebook-f"></i>
              Sign in with Facebook
            </button>
          </div>
          
          <div className="signup-prompt">
            <p>Don't have an account? <Link to="/signup">Sign up</Link></p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;