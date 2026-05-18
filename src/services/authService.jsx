import { supabase } from './supabaseClient';

export const loginUser = async (email, password) => {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw new Error(error.message || 'Authentication failed');
  return data;
};

export const registerUser = async ({ email, password, name }) => {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { display_name: name } },
  });
  if (error) throw new Error(error.message || 'Registration failed');
  return data;
};

export const logoutUser = async () => {
  const { error } = await supabase.auth.signOut();
  if (error) throw new Error(error.message || 'Logout failed');
  return true;
};

export const getCurrentUser = async () => {
  const { data: { user } } = await supabase.auth.getUser();
  return user ?? null;
};

export const updateUserProfile = async (userData) => {
  const { data, error } = await supabase.auth.updateUser({ data: userData });
  if (error) throw new Error(error.message || 'Failed to update profile');
  return data.user;
};

export const signInWithOAuth = async (provider, options = {}) => {
  const { data, error } = await supabase.auth.signInWithOAuth({ provider, options });
  if (error) throw new Error(error.message || 'OAuth authentication failed');
  return data;
};

// Named object consumed by AuthContext via dependency injection
export const authService = {
  loginUser,
  registerUser,
  logoutUser,
  getCurrentUser,
  updateUserProfile,
  signInWithOAuth,
};