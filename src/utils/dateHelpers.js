/**
 * Date helpers utility for LearnTrack Pro
 * Date formatting, validation, and manipulation functions using date-fns
 */

import { format, formatDistanceToNow, isPast, isFuture, isToday, isTomorrow, isThisWeek, addDays, parseISO } from 'date-fns';

/**
 * Format a timestamp to a readable date string
 * @param {number|Date} timestamp - Timestamp in milliseconds or Date object
 * @param {string} formatString - date-fns format string (default: 'MMM d, yyyy')
 * @returns {string} Formatted date string
 */
export function formatDate(timestamp, formatString = 'MMM d, yyyy') {
  if (!timestamp) {
    return 'No date';
  }
  try {
    const date = timestamp instanceof Date ? timestamp : new Date(timestamp);
    if (isNaN(date.getTime())) {
      return 'Invalid date';
    }
    return format(date, formatString);
  } catch (error) {
    console.warn('formatDate error:', error);
    return 'Invalid date';
  }
}

/**
 * Format a timestamp to date and time string
 * @param {number|Date} timestamp - Timestamp in milliseconds or Date object
 * @returns {string} Formatted date and time string (e.g., "Jan 15, 2024 3:30 PM")
 */
export function formatDateTime(timestamp) {
  return formatDate(timestamp, 'MMM d, yyyy h:mm a');
}

/**
 * Format a timestamp to time only string
 * @param {number|Date} timestamp - Timestamp in milliseconds or Date object
 * @returns {string} Formatted time string (e.g., "3:30 PM")
 */
export function formatTime(timestamp) {
  return formatDate(timestamp, 'h:mm a');
}

/**
 * Get relative time string (e.g., "in 3 days", "2 hours ago")
 * @param {number|Date} timestamp - Timestamp in milliseconds or Date object
 * @returns {string} Relative time string
 */
export function getRelativeTime(timestamp) {
  if (!timestamp) {
    return 'No date';
  }
  try {
    const date = timestamp instanceof Date ? timestamp : new Date(timestamp);
    if (isNaN(date.getTime())) {
      return 'Invalid date';
    }
    return formatDistanceToNow(date, { addSuffix: true });
  } catch (error) {
    console.warn('getRelativeTime error:', error);
    return 'Invalid date';
  }
}

/**
 * Get a user-friendly due date string
 * Shows "Today", "Tomorrow", relative time, or formatted date
 * @param {number|Date} timestamp - Timestamp in milliseconds or Date object
 * @returns {string} User-friendly due date string
 */
export function getDueDateLabel(timestamp) {
  if (!timestamp) {
    return 'No due date';
  }
  try {
    const date = timestamp instanceof Date ? timestamp : new Date(timestamp);
    if (isNaN(date.getTime())) {
      return 'Invalid date';
    }

    if (isToday(date)) {
      return 'Today';
    }
    if (isTomorrow(date)) {
      return 'Tomorrow';
    }
    if (isThisWeek(date)) {
      return format(date, 'EEEE'); // Day of week (Monday, Tuesday, etc.)
    }
    if (isPast(date)) {
      return `Overdue: ${formatDate(timestamp)}`;
    }
    if (isFuture(date)) {
      const daysUntil = Math.ceil((date.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
      if (daysUntil <= 7) {
        return `Due in ${daysUntil} day${daysUntil > 1 ? 's' : ''}`;
      }
      return formatDate(timestamp);
    }
    return formatDate(timestamp);
  } catch (error) {
    console.warn('getDueDateLabel error:', error);
    return formatDate(timestamp);
  }
}

/**
 * Check if a date is in the past
 * @param {number|Date} timestamp - Timestamp in milliseconds or Date object
 * @returns {boolean} True if date is in the past
 */
export function isDatePast(timestamp) {
  if (!timestamp) {
    return false;
  }
  try {
    const date = timestamp instanceof Date ? timestamp : new Date(timestamp);
    return !isNaN(date.getTime()) && isPast(date);
  } catch (error) {
    return false;
  }
}

/**
 * Check if a date is in the future
 * @param {number|Date} timestamp - Timestamp in milliseconds or Date object
 * @returns {boolean} True if date is in the future
 */
export function isDateFuture(timestamp) {
  if (!timestamp) {
    return false;
  }
  try {
    const date = timestamp instanceof Date ? timestamp : new Date(timestamp);
    return !isNaN(date.getTime()) && isFuture(date);
  } catch (error) {
    return false;
  }
}

/**
 * Check if a date is today
 * @param {number|Date} timestamp - Timestamp in milliseconds or Date object
 * @returns {boolean} True if date is today
 */
export function isDateToday(timestamp) {
  if (!timestamp) {
    return false;
  }
  try {
    const date = timestamp instanceof Date ? timestamp : new Date(timestamp);
    return !isNaN(date.getTime()) && isToday(date);
  } catch (error) {
    return false;
  }
}

/**
 * Get date N days from now
 * @param {number} days - Number of days to add (can be negative)
 * @returns {Date} Date object
 */
export function getDateDaysFromNow(days) {
  return addDays(new Date(), days);
}

/**
 * Get timestamp N days from now
 * @param {number} days - Number of days to add (can be negative)
 * @returns {number} Timestamp in milliseconds
 */
export function getTimestampDaysFromNow(days) {
  return getDateDaysFromNow(days).getTime();
}

/**
 * Validate if a timestamp is valid
 * @param {number|Date} timestamp - Timestamp in milliseconds or Date object
 * @returns {boolean} True if timestamp is valid
 */
export function isValidTimestamp(timestamp) {
  if (!timestamp) {
    return false;
  }
  try {
    const date = timestamp instanceof Date ? timestamp : new Date(timestamp);
    return !isNaN(date.getTime());
  } catch (error) {
    return false;
  }
}

/**
 * Convert Date object to timestamp (milliseconds)
 * @param {Date} date - Date object
 * @returns {number} Timestamp in milliseconds
 */
export function dateToTimestamp(date) {
  if (!date) {
    return null;
  }
  if (date instanceof Date) {
    return date.getTime();
  }
  if (typeof date === 'number') {
    return date;
  }
  return null;
}

/**
 * Convert timestamp to Date object
 * @param {number} timestamp - Timestamp in milliseconds
 * @returns {Date} Date object
 */
export function timestampToDate(timestamp) {
  if (!timestamp) {
    return null;
  }
  try {
    return new Date(timestamp);
  } catch (error) {
    return null;
  }
}


