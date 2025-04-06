import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { supabase } from '../../services/supabaseClient';
import './AuthCallback.css';

function AuthCallback() {
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState(null);

  useEffect(() => {
    const handleCallback = async () => {
      try {
        console.log("Auth callback handling. Location:", location);
        
        // Check for hash fragment from OAuth providers
        if (location.hash) {
          console.log('Hash detected in callback:', location.hash);
          
          // Extract tokens from hash
          const accessToken = getParameterFromHash('access_token');
          const refreshToken = getParameterFromHash('refresh_token');
          
          if (!accessToken) {
            throw new Error('No access token found in URL');
          }
          
          console.log('Access token found, setting session');
          
          // Set the session in Supabase
          const { data, error } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken || null
          });
          
          if (error) {
            console.error('Error setting session:', error);
            throw error;
          }
          
          if (data?.session) {
            console.log('Session established:', data.session.user.email);
            localStorage.setItem('token', data.session.access_token);
            localStorage.setItem('user', JSON.stringify(data.session.user));
            
            // Navigate to home page
            navigate('/', { replace: true });
            return;
          }
        } else {
          console.log('No hash found, checking current session');
        }
        
        // If no hash, check current session
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        
        if (sessionError) {
          console.error('Session error:', sessionError);
          throw sessionError;
        }

        if (session) {
          console.log('Existing session found');
          localStorage.setItem('token', session.access_token);
          localStorage.setItem('user', JSON.stringify(session.user));
          navigate('/', { replace: true });
        } else {
          console.log('No session found, redirecting to login');
          navigate('/login', { replace: true });
        }
      } catch (err) {
        console.error('Authentication callback error:', err);
        setError(err.message);
        // Wait 3 seconds before redirecting to login on error
        setTimeout(() => {
          navigate('/login', { replace: true });
        }, 3000);
      }
    };

    // Helper function to extract parameters from hash
    const getParameterFromHash = (param) => {
      try {
        const hash = location.hash.substring(1); // Remove the # symbol
        const params = new URLSearchParams(hash);
        return params.get(param);
      } catch (e) {
        console.error('Error parsing hash parameter:', e);
        return null;
      }
    };

    handleCallback();
  }, [navigate, location]);

  if (error) {
    return (
      <div className="auth-callback error">
        <h2>Authentication Error</h2>
        <p>{error}</p>
        <p>Redirecting to login...</p>
      </div>
    );
  }

  return (
    <div className="auth-callback">
      <h2>Processing authentication...</h2>
      <p>Please wait while we complete your login...</p>
    </div>
  );
}

export default AuthCallback;