import React, { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { supabase } from '../../services/supabaseClient';
import './AuthCallback.css';

function AuthCallback() {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const handleCallback = async () => {
      try {
        // Check for hash fragment from OAuth providers
        if (location.hash) {
          console.log('Hash detected, processing OAuth callback');
          
          // Let supabase process the OAuth response
          const { data, error } = await supabase.auth.setSession({
            access_token: getParameterFromHash('access_token'),
            refresh_token: getParameterFromHash('refresh_token')
          });
          
          if (error) throw error;
          
          if (data?.session) {
            localStorage.setItem('token', data.session.access_token);
            localStorage.setItem('user', JSON.stringify(data.session.user));
            navigate('/');
            return;
          }
        }
        
        // Regular session check
        const { data: { session }, error } = await supabase.auth.getSession();
        
        if (error) {
          console.error('Auth error:', error);
          navigate('/login');
          return;
        }

        if (session) {
          localStorage.setItem('token', session.access_token);
          localStorage.setItem('user', JSON.stringify(session.user));
          navigate('/');
        } else {
          navigate('/login');
        }
      } catch (err) {
        console.error('Authentication callback error:', err);
        navigate('/login');
      }
    };

    // Helper function to extract parameters from hash
    const getParameterFromHash = (param) => {
      const hash = location.hash.substring(1); // Remove the # symbol
      const params = new URLSearchParams(hash);
      return params.get(param);
    };

    handleCallback();
  }, [navigate, location]);

  return (
    <div className="auth-callback">
      <h2>Processing authentication...</h2>
      <p>Please wait while we complete your login...</p>
    </div>
  );
}

export default AuthCallback;