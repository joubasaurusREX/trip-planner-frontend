import { supabase } from './supabaseClient';

/**
 * Supabase Authentication Service Implementation
 */
export class SupabaseAuthService {
  /**
   * Login user with email and password
   * @param {string} email - User email
   * @param {string} password - User password
   * @returns {Promise} - Response from Supabase auth
   */
  async loginUser(email, password) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    
    if (error) {
      throw new Error(error.message || 'Authentication failed');
    }
    
    return data;
  }
  
  /**
   * Register a new user
   * @param {Object} userData - User registration data
   * @returns {Promise} - Response from Supabase auth
   */
  async registerUser({ email, password, name }) {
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
  }
  
  /**
   * Logout user
   * @returns {Promise} - Response from Supabase auth
   */
  async logoutUser() {
    const { error } = await supabase.auth.signOut();
    
    if (error) {
      throw new Error(error.message || 'Logout failed');
    }
    
    return true;
  }
  
  /**
   * Get current user profile
   * @returns {Promise} - Response from Supabase auth
   */
  async getCurrentUser() {
    const { data: { session } } = await supabase.auth.getSession();
    
    if (!session) {
      return null;
    }
    
    const { data: { user } } = await supabase.auth.getUser();
    return user;
  }
  
  /**
   * Update user profile
   * @param {Object} userData - User profile data to update
   * @returns {Promise} - Response from Supabase auth
   */
  async updateUserProfile(userData) {
    const { data, error } = await supabase.auth.updateUser({
      data: userData
    });
    
    if (error) {
      throw new Error(error.message || 'Failed to update profile');
    }
    
    return data.user;
  }

  /**
   * Sign in with OAuth provider
   * @param {string} provider - OAuth provider (e.g., 'google', 'facebook')
   * @param {Object} options - Additional options
   * @returns {Promise} - Response from Supabase auth
   */
  async signInWithOAuth(provider, options = {}) {
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider,
      options
    });

    if (error) {
      throw new Error(error.message || 'OAuth authentication failed');
    }

    return data;
  }
}

// Create default instance
export const authService = new SupabaseAuthService();

// Export singleton methods for backward compatibility
export const loginUser = (email, password) => authService.loginUser(email, password);
export const registerUser = (userData) => authService.registerUser(userData);
export const logoutUser = () => authService.logoutUser();
export const getCurrentUser = () => authService.getCurrentUser();
export const updateUserProfile = (userData) => authService.updateUserProfile(userData);