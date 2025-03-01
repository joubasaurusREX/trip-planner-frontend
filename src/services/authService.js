import { supabase } from './supabaseClient';

/**
 * Login user with email and password
 * @param {string} email - User email
 * @param {string} password - User password
 * @returns {Promise} - Response from Supabase auth
 */
export const loginUser = async (email, password) => {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  
  if (error) {
    throw new Error(error.message || 'Authentication failed');
  }
  
  return data;
};

/**
 * Register a new user
 * @param {Object} userData - User registration data
 * @returns {Promise} - Response from Supabase auth
 */
export const registerUser = async ({ email, password, name }) => {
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
};

/**
 * Logout user
 * @returns {Promise} - Response from Supabase auth
 */
export const logoutUser = async () => {
  const { error } = await supabase.auth.signOut();
  
  if (error) {
    throw new Error(error.message || 'Logout failed');
  }
  
  return true;
};

/**
 * Get current user profile
 * @returns {Promise} - Response from Supabase auth
 */
export const getCurrentUser = async () => {
  const { data: { session } } = await supabase.auth.getSession();
  
  if (!session) {
    return null;
  }
  
  const { data: { user } } = await supabase.auth.getUser();
  return user;
};

/**
 * Update user profile
 * @param {Object} userData - User profile data to update
 * @returns {Promise} - Response from Supabase auth
 */
export const updateUserProfile = async (userData) => {
  const { data, error } = await supabase.auth.updateUser({
    data: userData
  });
  
  if (error) {
    throw new Error(error.message || 'Failed to update profile');
  }
  
  return data.user;
};