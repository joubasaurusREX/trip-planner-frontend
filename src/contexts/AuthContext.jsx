import React, { createContext, useContext, useState, useEffect } from 'react';
import { neon } from '../services/neonClient';
import logger from '../utils/logger';

// Create Auth Context
export const AuthContext = createContext();
const COMPONENT_NAME = 'AuthContext';

// Auth Provider Component with DI
export const AuthProvider = ({ authService = null, children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Use injected auth service or default to using methods from the existing authService.js
  const auth = authService || {
    loginUser: async (email, password) => {
      const { data, error } = await neon.auth.signInWithPassword({
        email,
        password,
      });
      
      if (error) {
        throw new Error(error.message || 'Authentication failed');
      }
      
      return data;
    },
    
    registerUser: async ({ email, password, name }) => {
      const { data, error } = await neon.auth.signUp({
        email,
        password,
        options: {
          data: {
            displayName: name,
          }
        }
      });
      
      if (error) {
        throw new Error(error.message || 'Registration failed');
      }
      
      return data;
    },
    
    logoutUser: async () => {
      const { error } = await neon.auth.signOut();
      
      if (error) {
        throw new Error(error.message || 'Logout failed');
      }
      
      return true;
    },
    
    getCurrentUser: async () => {
      const { data: { session } } = await neon.auth.getSession();
      
      if (!session) {
        return null;
      }
      
      const { data: { user } } = await neon.auth.getUser();
      return user;
    },
    
    updateUserProfile: async (userData) => {
      const { data, error } = await neon.auth.updateUser({
        data: userData
      });
      
      if (error) {
        throw new Error(error.message || 'Failed to update profile');
      }
      
      return data.user;
    },

    signInWithOAuth: async (provider, options = {}) => {
      const { data, error } = await neon.auth.signInWithOAuth({
        provider,
        options
      });

      if (error) {
        throw new Error(error.message || 'OAuth authentication failed');
      }

      return data;
    }
  };

  // Initialize auth and set up listener
  useEffect(() => {
    // Set up auth state listener
    const { data: authListener } = neon.auth.onAuthStateChange(
      async (event, session) => {
        logger.info(COMPONENT_NAME, 'Auth state changed', { event });
        
        if (event === 'SIGNED_IN' && session) {
          setUser(session.user);
        } else if (event === 'SIGNED_OUT') {
          setUser(null);
        }
        setLoading(false);
      }
    );

    // Initial session check
    const checkSession = async () => {
      const { data } = await neon.auth.getSession();
      if (data.session) {
        setUser(data.session.user);
      }
      setLoading(false);
    };

    checkSession();

    return () => {
      if (authListener) authListener.subscription.unsubscribe();
    };
  }, []);

  // Wrap auth service methods with state management
  const login = async (email, password) => {
    try {
      logger.info(COMPONENT_NAME, 'Attempting email login', { email });
      setLoading(true);
      const data = await auth.loginUser(email, password);
      logger.info(COMPONENT_NAME, 'Login successful', {
        userId: data.user?.id
      });
      setUser(data.user);
      return data;
    } catch (error) {
      logger.error(COMPONENT_NAME, 'Login failed', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const register = async (userData) => {
    try {
      setLoading(true);
      const data = await auth.registerUser(userData);
      setUser(data.user);
      return data;
    } catch (error) {
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      setLoading(true);
      await auth.logoutUser();
      setUser(null);
      return true;
    } catch (error) {
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const updateProfile = async (userData) => {
    try {
      setLoading(true);
      const updatedUser = await auth.updateUserProfile(userData);
      setUser(updatedUser);
      return updatedUser;
    } catch (error) {
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const signInWithGoogle = async (options = {}) => {
    try {
      logger.info(COMPONENT_NAME, 'Starting Google OAuth sign-in process');
      setLoading(true);
      
      // Ensure the redirectTo is using the auth callback route
      const redirectTo = `${window.location.origin}/auth/callback`;
      logger.info(COMPONENT_NAME, 'Setting redirect URL', { redirectTo });
      
      const redirectOptions = {
        redirectTo,
        ...options
      };
      
      const result = await auth.signInWithOAuth('google', redirectOptions);
      logger.info(COMPONENT_NAME, 'OAuth sign-in initiated', {
        provider: 'google',
        hasUrl: !!result?.url
      });
      
      return result;
    } catch (error) {
      logger.error(COMPONENT_NAME, 'Google sign-in failed:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const value = {
    user,
    loading,
    login,
    register,
    logout,
    updateProfile,
    signInWithGoogle,
    isAuthenticated: !!user
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    logger.error(COMPONENT_NAME, 'useAuth must be used within an AuthProvider');
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};