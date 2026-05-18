import { createClient } from '@supabase/supabase-js';
import logger from '../utils/logger';

const COMPONENT_NAME = 'SupabaseClient';

const supabaseUrl = process.env.REACT_APP_SUPABASE_URL;
const supabaseAnonKey = process.env.REACT_APP_SUPABASE_ANON_KEY;

logger.info(COMPONENT_NAME, 'Initializing Supabase client', {
  hasUrl: !!supabaseUrl,
  hasAnonKey: !!supabaseAnonKey
});

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
  },
  global: {
    fetch: (...args) =>
      fetch(...args).then(response => {
        if (!response.ok) {
          logger.warn(COMPONENT_NAME, 'API Error Response', {
            status: response.status,
            url: response.url,
          });
        }
        return response;
      }).catch(error => {
        logger.error(COMPONENT_NAME, 'API Fetch Error', error);
        throw error;
      }),
  },
});

// Log initialization completion
logger.info(COMPONENT_NAME, 'Supabase client initialized');