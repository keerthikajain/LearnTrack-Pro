/**
 * Formatters utility for LearnTrack Pro
 * Centralized formatting functions used across the app
 */

/**
 * Format count with zero-padding for numbers less than 10
 * Example: 5 -> "05", 12 -> "12"
 * @param {number} n - The number to format
 * @returns {string} Formatted count string
 */
export function formatCount(n) {
  if (n == null || isNaN(n)) {
    return '00';
  }
  const num = Number(n);
  return num < 10 ? `0${num}` : String(num);
}

/**
 * Format a number to a specific decimal places
 * @param {number} num - The number to format
 * @param {number} decimals - Number of decimal places (default: 1)
 * @returns {string} Formatted number string
 */
export function formatDecimal(num, decimals = 1) {
  if (num == null || isNaN(num)) {
    return '0.0';
  }
  return Number(num).toFixed(decimals);
}

/**
 * Format percentage
 * @param {number} value - The value (0-100)
 * @param {number} decimals - Number of decimal places (default: 0)
 * @returns {string} Formatted percentage string (e.g., "85%")
 */
export function formatPercentage(value, decimals = 0) {
  if (value == null || isNaN(value)) {
    return '0%';
  }
  return `${Number(value).toFixed(decimals)}%`;
}

/**
 * Format study time from minutes to hours
 * @param {number} minutes - Total minutes
 * @param {number} decimals - Number of decimal places (default: 1)
 * @returns {string} Formatted hours string (e.g., "2.5h")
 */
export function formatStudyHours(minutes, decimals = 1) {
  if (minutes == null || isNaN(minutes)) {
    return '0.0h';
  }
  const hours = Number(minutes) / 60;
  return `${hours.toFixed(decimals)}h`;
}

/**
 * Format large numbers with K/M suffixes
 * @param {number} num - The number to format
 * @returns {string} Formatted string (e.g., "1.2K", "5M")
 */
export function formatLargeNumber(num) {
  if (num == null || isNaN(num)) {
    return '0';
  }
  const n = Number(num);
  if (n >= 1000000) {
    return `${(n / 1000000).toFixed(1)}M`;
  }
  if (n >= 1000) {
    return `${(n / 1000).toFixed(1)}K`;
  }
  return String(n);
}


