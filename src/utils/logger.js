/**
 * Logger utility to standardize logging across the application
 * Works in both development and production (Vercel) environments
 */
const logger = {
  /**
   * Log info message
   * @param {string} context - The context/component name
   * @param {string} message - The log message
   * @param {any} data - Optional data to log
   */
  info: (context, message, data) => {
    if (process.env.NODE_ENV === 'development') {
      console.log(`[${context}] ${message}`, data !== undefined ? data : '');
    } else {
      // In production, make sure messages appear in Vercel logs
      console.log(JSON.stringify({
        level: 'info',
        context,
        message,
        data: data || null,
        timestamp: new Date().toISOString()
      }));
    }
  },

  /**
   * Log warning message
   * @param {string} context - The context/component name
   * @param {string} message - The log message
   * @param {any} data - Optional data to log
   */
  warn: (context, message, data) => {
    if (process.env.NODE_ENV === 'development') {
      console.warn(`[${context}] ${message}`, data !== undefined ? data : '');
    } else {
      console.warn(JSON.stringify({
        level: 'warn',
        context,
        message,
        data: data || null,
        timestamp: new Date().toISOString()
      }));
    }
  },

  /**
   * Log error message
   * @param {string} context - The context/component name
   * @param {string} message - The log message
   * @param {Error|any} error - The error object or data
   */
  error: (context, message, error) => {
    if (process.env.NODE_ENV === 'development') {
      console.error(`[${context}] ${message}`, error || '');
    } else {
      const errorData = error instanceof Error ? {
        message: error.message,
        stack: error.stack,
        name: error.name
      } : error;

      console.error(JSON.stringify({
        level: 'error',
        context,
        message,
        error: errorData || null,
        timestamp: new Date().toISOString()
      }));
    }
  }
};

export default logger;