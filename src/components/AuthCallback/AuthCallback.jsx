import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { neon } from '../../services/neonClient';
import logger from '../../utils/logger';
import './AuthCallback.css';

const COMPONENT_NAME = 'AuthCallback';

// Landing page after Google sign-in. Neon Auth finishes the OAuth
// handshake itself when the session is read, so all this page does
// is wait for the session and send the user on.
function AuthCallback() {
  const navigate = useNavigate();
  const [error, setError] = useState(null);

  useEffect(() => {
    let timeoutId;

    const handleCallback = async () => {
      try {
        const params = new URLSearchParams(window.location.search);
        const oauthError = params.get('error');
        if (oauthError) {
          throw new Error(params.get('error_description') || oauthError);
        }

        const { data, error: sessionError } = await neon.auth.getSession();
        if (sessionError) throw sessionError;

        if (data?.session) {
          logger.info(COMPONENT_NAME, 'Session established', {
            userId: data.session.user?.id,
          });
          navigate('/', { replace: true });
        } else {
          logger.warn(COMPONENT_NAME, 'No session found, redirecting to login');
          navigate('/login', { replace: true });
        }
      } catch (err) {
        logger.error(COMPONENT_NAME, 'Authentication callback error:', err);
        setError(err.message);
        timeoutId = setTimeout(() => navigate('/login', { replace: true }), 3000);
      }
    };

    handleCallback();
    return () => clearTimeout(timeoutId);
  }, [navigate]);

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
