import { getAll } from '../navigation/db/sqlite';
import { fetchAssignmentsByCourse } from '../navigation/db/assignments';

/**
 * Get completion rate percentage for a course
 * @param {string} courseId
 * @returns {Promise<number>} Completion percentage (0-100)
 */
export async function getCompletionRateForCourse(courseId) {
  try {
    const assignments = await fetchAssignmentsByCourse(courseId);
    if (!assignments || assignments.length === 0) {
      return 0;
    }

    const completed = assignments.filter((a) => a.completed === 1).length;
    const total = assignments.length;
    return Math.round((completed / total) * 100);
  } catch (error) {
    console.warn('getCompletionRateForCourse error', error);
    return 0;
  }
}

/**
 * Get total study time in minutes for a course
 * @param {string} courseId
 * @returns {Promise<number>} Total study minutes
 */
export async function getTotalStudyTimeForCourse(courseId) {
  try {
    const assignments = await fetchAssignmentsByCourse(courseId);
    if (!assignments || assignments.length === 0) {
      return 0;
    }

    return assignments.reduce(
      (sum, assignment) => sum + Number(assignment.study_time_minutes || 0),
      0
    );
  } catch (error) {
    console.warn('getTotalStudyTimeForCourse error', error);
    return 0;
  }
}

/**
 * Get upcoming assignments within specified days
 * @param {number} days - Number of days to look ahead (default: 7)
 * @returns {Promise<Array>} Array of assignments sorted by due_date ascending
 */
export async function getUpcomingAssignments(days = 7) {
  try {
    const now = Date.now();
    const futureDate = now + days * 24 * 60 * 60 * 1000;

    const rows = await getAll(
      `SELECT * FROM assignments
       WHERE due_date IS NOT NULL
       AND due_date >= ?
       AND due_date <= ?
       ORDER BY due_date ASC;`,
      [now, futureDate]
    );

    return rows || [];
  } catch (error) {
    console.warn('getUpcomingAssignments error', error);
    return [];
  }
}

