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
    detectSessionInUrl: true, // Important for OAuth callbacks
    flowType: 'pkce', // More secure flow type for OAuth
    debug: process.env.NODE_ENV === 'development',
    storage: {
      getItem: (key) => {
        const value = localStorage.getItem(key);
        logger.info(COMPONENT_NAME, `Storage: Retrieved ${key}`, { 
          hasValue: !!value 
        });
        return value;
      },
      setItem: (key, value) => {
        logger.info(COMPONENT_NAME, `Storage: Setting ${key}`);
        localStorage.setItem(key, value);
      },
      removeItem: (key) => {
        logger.info(COMPONENT_NAME, `Storage: Removing ${key}`);
        localStorage.removeItem(key);
      }
    }
  },
  global: {
    // Log errors for all Supabase requests
    fetch: (...args) => {
      logger.info(COMPONENT_NAME, 'API Request', {
        url: args[0],
        method: args[1]?.method || 'GET'
      });
      return fetch(...args).then(response => {
        if (!response.ok) {
          logger.warn(COMPONENT_NAME, 'API Error Response', {
            status: response.status,
            url: response.url,
          });
        } else {
          logger.info(COMPONENT_NAME, 'API Success Response', {
            status: response.status,
          });
        }
        return response;
      }).catch(error => {
        logger.error(COMPONENT_NAME, 'API Fetch Error', error);
        throw error;
      });
    }
  }
});

// Log initialization completion
logger.info(COMPONENT_NAME, 'Supabase client initialized');