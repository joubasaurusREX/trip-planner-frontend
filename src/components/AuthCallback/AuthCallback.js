import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { supabase } from '../../services/supabaseClient';
import logger from '../../utils/logger';
import './AuthCallback.css';

function AuthCallback() {
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState(null);
  const COMPONENT_NAME = 'AuthCallback';

  useEffect(() => {
    const handleCallback = async () => {
      try {
        logger.info(COMPONENT_NAME, "Auth callback handling initiated", {
          pathname: location.pathname,
          hash: location.hash ? `${location.hash.substring(0, 20)}...` : null,
          hasHash: !!location.hash
        });
        
        // Check for hash fragment from OAuth providers
        if (location.hash) {
          logger.info(COMPONENT_NAME, 'Hash detected in callback');
          
          // Extract tokens from hash
          const accessToken = getParameterFromHash('access_token');
          const refreshToken = getParameterFromHash('refresh_token');
          
          if (!accessToken) {
            logger.error(COMPONENT_NAME, 'No access token found in URL');
            throw new Error('No access token found in URL');
          }
          
          logger.info(COMPONENT_NAME, 'Access token found, setting session', {
            tokenLength: accessToken.length,
            hasRefreshToken: !!refreshToken
          });
          
          // Set the session in Supabase
          const { data, error } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken || null
          });
          
          if (error) {
            logger.error(COMPONENT_NAME, 'Error setting session:', error);
            throw error;
          }
          
          if (data?.session) {
            const userEmail = data.session.user?.email || 'unknown';
            logger.info(COMPONENT_NAME, `Session established for ${userEmail}`, {
              userId: data.session.user?.id,
              provider: data.session.user?.app_metadata?.provider
            });
            
            localStorage.setItem('token', data.session.access_token);
            localStorage.setItem('user', JSON.stringify(data.session.user));
            
            // Navigate to home page
            logger.info(COMPONENT_NAME, 'Auth successful, redirecting to home page');
            navigate('/', { replace: true });
            return;
          }
        } else {
          logger.info(COMPONENT_NAME, 'No hash found, checking current session');
        }
        
        // If no hash, check current session
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        
        if (sessionError) {
          logger.error(COMPONENT_NAME, 'Session error:', sessionError);
          throw sessionError;
        }

        if (session) {
          logger.info(COMPONENT_NAME, 'Existing session found', { 
            userId: session.user.id,
            email: session.user.email
          });
          localStorage.setItem('token', session.access_token);
          localStorage.setItem('user', JSON.stringify(session.user));
          navigate('/', { replace: true });
        } else {
          logger.warn(COMPONENT_NAME, 'No session found, redirecting to login');
          navigate('/login', { replace: true });
        }
      } catch (err) {
        logger.error(COMPONENT_NAME, 'Authentication callback error:', err);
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
        const value = params.get(param);
        logger.info(COMPONENT_NAME, `Extracted ${param} from hash`, { 
          hasValue: !!value,
          valueLength: value ? value.length : 0
        });
        return value;
      } catch (e) {
        logger.error(COMPONENT_NAME, 'Error parsing hash parameter:', e);
        return null;
      }
    };

    handleCallback();
  }, [navigate, location]);

  if (error) {
    logger.warn(COMPONENT_NAME, 'Rendering error state', { errorMessage: error });
    return (
      <div className="auth-callback error">
        <h2>Authentication Error</h2>
        <p>{error}</p>
        <p>Redirecting to login...</p>
      </div>
    );
  }

  logger.info(COMPONENT_NAME, 'Rendering loading state');
  return (
    <div className="auth-callback">
      <h2>Processing authentication...</h2>
      <p>Please wait while we complete your login...</p>
    </div>
  );
}

export default AuthCallback;