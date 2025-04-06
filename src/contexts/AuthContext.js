import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../services/supabaseClient';

// Create Auth Context
export const AuthContext = createContext();

// Auth Provider Component with DI
export const AuthProvider = ({ authService = null, children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Use injected auth service or default to using methods from the existing authService.js
  const auth = authService || {
    loginUser: async (email, password) => {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      
      if (error) {
        throw new Error(error.message || 'Authentication failed');
      }
      
      return data;
    },
    
    registerUser: async ({ email, password, name }) => {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            display_name: name,
          }
        }
      });
      
      if (error) {
        throw new Error(error.message || 'Registration failed');
      }
      
      return data;
    },
    
    logoutUser: async () => {
      const { error } = await supabase.auth.signOut();
      
      if (error) {
        throw new Error(error.message || 'Logout failed');
      }
      
      return true;
    },
    
    getCurrentUser: async () => {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        return null;
      }
      
      const { data: { user } } = await supabase.auth.getUser();
      return user;
    },
    
    updateUserProfile: async (userData) => {
      const { data, error } = await supabase.auth.updateUser({
        data: userData
      });
      
      if (error) {
        throw new Error(error.message || 'Failed to update profile');
      }
      
      return data.user;
    },

    signInWithOAuth: async (provider, options = {}) => {
      const { data, error } = await supabase.auth.signInWithOAuth({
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
    const initializeAuth = async () => {
      try {
        const user = await auth.getCurrentUser();
        setUser(user);
      } catch (error) {
        console.error('Error initializing auth:', error);
      } finally {
        setLoading(false);
      }
    };

    // Set up auth state listener
    const { data: authListener } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (event === 'SIGNED_IN' && session) {
          const { user } = session;
          setUser(user);
        } else if (event === 'SIGNED_OUT') {
          setUser(null);
        } else if (event === 'USER_UPDATED' && session) {
          setUser(session.user);
        }
        setLoading(false);
      }
    );

    initializeAuth();

    // Clean up subscription
    return () => {
      if (authListener && authListener.subscription) {
        authListener.subscription.unsubscribe();
      }
    };
  }, []);

  // Wrap auth service methods with state management
  const login = async (email, password) => {
    try {
      setLoading(true);
      const data = await auth.loginUser(email, password);
      setUser(data.user);
      return data;
    } catch (error) {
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
      localStorage.removeItem('token');
      localStorage.removeItem('user');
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
      setLoading(true);
      
      // Ensure the redirectTo is using the auth callback route
      const redirectOptions = {
        redirectTo: `${window.location.origin}/auth/callback`,
        ...options
      };
      
      return await auth.signInWithOAuth('google', redirectOptions);
    } catch (error) {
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
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};