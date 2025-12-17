/**
 * Date parsing utilities for flexible time period input
 * Supports: year (2025), month (2025-01), date range (2025-01-01:2025-12-31)
 */

/**
 * Parse time period input into start and end dates
 * @param {string} period - Time period string (year, month, or range)
 * @returns {{start: string, end: string}} - ISO date strings
 */
function parseTimePeriod(period) {
  if (!period) {
    // Default to current year
    const year = new Date().getFullYear();
    return {
      start: `${year}-01-01T00:00:00Z`,
      end: `${year}-12-31T23:59:59Z`,
    };
  }

  // Check if it's a date range (format: YYYY-MM-DD:YYYY-MM-DD)
  if (period.includes(':')) {
    const [start, end] = period.split(':');
    return {
      start: ensureTimezone(start.trim()),
      end: ensureTimezone(end.trim()),
    };
  }

  // Check if it's a month (format: YYYY-MM)
  if (period.match(/^\d{4}-\d{2}$/)) {
    const [year, month] = period.split('-');
    const monthNum = parseInt(month, 10);
    const lastDay = new Date(year, monthNum, 0).getDate();
    
    return {
      start: `${year}-${month}-01T00:00:00Z`,
      end: `${year}-${month}-${lastDay.toString().padStart(2, '0')}T23:59:59Z`,
    };
  }

  // Check if it's a year (format: YYYY)
  if (period.match(/^\d{4}$/)) {
    return {
      start: `${period}-01-01T00:00:00Z`,
      end: `${period}-12-31T23:59:59Z`,
    };
  }

  throw new Error(`Invalid time period format: ${period}. Use YYYY, YYYY-MM, or YYYY-MM-DD:YYYY-MM-DD`);
}

/**
 * Ensure date string has timezone
 * @param {string} dateStr - Date string
 * @returns {string} - Date string with timezone
 */
function ensureTimezone(dateStr) {
  if (dateStr.includes('T')) {
    return dateStr.endsWith('Z') ? dateStr : `${dateStr}Z`;
  }
  return `${dateStr}T00:00:00Z`;
}

/**
 * Format date for display
 * @param {string} dateStr - ISO date string
 * @returns {string} - Formatted date string
 */
function formatDate(dateStr) {
  const date = new Date(dateStr);
  return date.toISOString().split('T')[0];
}

/**
 * Get period description for display
 * @param {string} period - Time period string
 * @returns {string} - Human-readable period description
 */
function getPeriodDescription(period) {
  if (!period) {
    return `current year (${new Date().getFullYear()})`;
  }

  if (period.includes(':')) {
    const [start, end] = period.split(':');
    return `${start.trim()} to ${end.trim()}`;
  }

  if (period.match(/^\d{4}-\d{2}$/)) {
    const [year, month] = period.split('-');
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'];
    return `${monthNames[parseInt(month, 10) - 1]} ${year}`;
  }

  if (period.match(/^\d{4}$/)) {
    return `year ${period}`;
  }

  return period;
}

module.exports = {
  parseTimePeriod,
  formatDate,
  getPeriodDescription,
};

