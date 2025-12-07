// Default courses and assignments that are preloaded for every user
import { v4 as uuidv4 } from 'uuid';
import { getFirst, run, transaction } from './sqlite';

// Default courses data
const DEFAULT_COURSES = [
  {
    id: 'default_course_cs101',
    title: 'Introduction to Computer Science',
    code: 'CS101',
    color: '#7C4DFF',
    expected_hours: 10,
  },
  {
    id: 'default_course_cs201',
    title: 'Data Structures and Algorithms',
    code: 'CS201',
    color: '#C39AFF',
    expected_hours: 12,
  },
  {
    id: 'default_course_cs301',
    title: 'Database Systems',
    code: 'CS301',
    color: '#FF8A80',
    expected_hours: 8,
  },
  {
    id: 'default_course_cs401',
    title: 'Web Development',
    code: 'CS401',
    color: '#7C4DFF',
    expected_hours: 15,
  },
  {
    id: 'default_course_cs501',
    title: 'Mobile App Development',
    code: 'CS501',
    color: '#C39AFF',
    expected_hours: 14,
  },
];

// Default chapters data
const DEFAULT_CHAPTERS = [
  // CS101 chapters
  { id: 'ch_cs101_1', course_id: 'default_course_cs101', title: 'Introduction to Programming', chapter_number: 1, completed: 1 },
  { id: 'ch_cs101_2', course_id: 'default_course_cs101', title: 'Variables and Data Types', chapter_number: 2, completed: 1 },
  { id: 'ch_cs101_3', course_id: 'default_course_cs101', title: 'Control Structures', chapter_number: 3, completed: 1 },
  { id: 'ch_cs101_4', course_id: 'default_course_cs101', title: 'Functions and Modules', chapter_number: 4, completed: 0 },
  { id: 'ch_cs101_5', course_id: 'default_course_cs101', title: 'Object-Oriented Programming', chapter_number: 5, completed: 0 },
  
  // CS201 chapters
  { id: 'ch_cs201_1', course_id: 'default_course_cs201', title: 'Arrays and Linked Lists', chapter_number: 1, completed: 1 },
  { id: 'ch_cs201_2', course_id: 'default_course_cs201', title: 'Stacks and Queues', chapter_number: 2, completed: 1 },
  { id: 'ch_cs201_3', course_id: 'default_course_cs201', title: 'Trees and Graphs', chapter_number: 3, completed: 0 },
  { id: 'ch_cs201_4', course_id: 'default_course_cs201', title: 'Sorting Algorithms', chapter_number: 4, completed: 0 },
  { id: 'ch_cs201_5', course_id: 'default_course_cs201', title: 'Searching Algorithms', chapter_number: 5, completed: 0 },
  { id: 'ch_cs201_6', course_id: 'default_course_cs201', title: 'Dynamic Programming', chapter_number: 6, completed: 0 },
  
  // CS301 chapters
  { id: 'ch_cs301_1', course_id: 'default_course_cs301', title: 'Database Fundamentals', chapter_number: 1, completed: 1 },
  { id: 'ch_cs301_2', course_id: 'default_course_cs301', title: 'SQL Basics', chapter_number: 2, completed: 1 },
  { id: 'ch_cs301_3', course_id: 'default_course_cs301', title: 'Advanced SQL', chapter_number: 3, completed: 1 },
  { id: 'ch_cs301_4', course_id: 'default_course_cs301', title: 'Database Design', chapter_number: 4, completed: 0 },
  { id: 'ch_cs301_5', course_id: 'default_course_cs301', title: 'Normalization', chapter_number: 5, completed: 0 },
  
  // CS401 chapters
  { id: 'ch_cs401_1', course_id: 'default_course_cs401', title: 'HTML & CSS Basics', chapter_number: 1, completed: 1 },
  { id: 'ch_cs401_2', course_id: 'default_course_cs401', title: 'JavaScript Fundamentals', chapter_number: 2, completed: 1 },
  { id: 'ch_cs401_3', course_id: 'default_course_cs401', title: 'React Introduction', chapter_number: 3, completed: 0 },
  { id: 'ch_cs401_4', course_id: 'default_course_cs401', title: 'State Management', chapter_number: 4, completed: 0 },
  { id: 'ch_cs401_5', course_id: 'default_course_cs401', title: 'Backend with Node.js', chapter_number: 5, completed: 0 },
  { id: 'ch_cs401_6', course_id: 'default_course_cs401', title: 'REST APIs', chapter_number: 6, completed: 0 },
  
  // CS501 chapters
  { id: 'ch_cs501_1', course_id: 'default_course_cs501', title: 'Mobile Development Intro', chapter_number: 1, completed: 1 },
  { id: 'ch_cs501_2', course_id: 'default_course_cs501', title: 'React Native Basics', chapter_number: 2, completed: 0 },
  { id: 'ch_cs501_3', course_id: 'default_course_cs501', title: 'Navigation Patterns', chapter_number: 3, completed: 0 },
  { id: 'ch_cs501_4', course_id: 'default_course_cs501', title: 'Native Modules', chapter_number: 4, completed: 0 },
  { id: 'ch_cs501_5', course_id: 'default_course_cs501', title: 'App Deployment', chapter_number: 5, completed: 0 },
];

// Default users data (for demo purposes)
const DEFAULT_USERS = [
  { id: 'user_1', email: 'student1@example.com', name: 'Alice Johnson', role: 'student' },
  { id: 'user_2', email: 'student2@example.com', name: 'Bob Smith', role: 'student' },
  { id: 'user_3', email: 'student3@example.com', name: 'Carol Williams', role: 'student' },
  { id: 'user_4', email: 'student4@example.com', name: 'David Brown', role: 'student' },
  { id: 'user_5', email: 'student5@example.com', name: 'Emma Davis', role: 'student' },
];

// Default assignments data
const DEFAULT_ASSIGNMENTS = [
  // CS101 assignments
  {
    id: 'default_assignment_cs101_1',
    course_id: 'default_course_cs101',
    title: 'Complete Chapter 1 Exercises',
    description: 'Read chapter 1 and complete all practice problems',
    due_date: Date.now() + 3 * 24 * 60 * 60 * 1000, // 3 days from now
    estimated_minutes: 120,
  },
  {
    id: 'default_assignment_cs101_2',
    course_id: 'default_course_cs101',
    title: 'Midterm Project Proposal',
    description: 'Submit a 2-page proposal for your midterm project',
    due_date: Date.now() + 10 * 24 * 60 * 60 * 1000, // 10 days from now
    estimated_minutes: 180,
  },
  {
    id: 'default_assignment_cs101_3',
    course_id: 'default_course_cs101',
    title: 'Lab Assignment 3',
    description: 'Implement basic sorting algorithms',
    due_date: Date.now() + 1 * 24 * 60 * 60 * 1000, // 1 day from now
    estimated_minutes: 90,
  },
  // CS201 assignments
  {
    id: 'default_assignment_cs201_1',
    course_id: 'default_course_cs201',
    title: 'Binary Tree Implementation',
    description: 'Implement a binary search tree with insert, delete, and search operations',
    due_date: Date.now() + 5 * 24 * 60 * 60 * 1000, // 5 days from now
    estimated_minutes: 240,
  },
  {
    id: 'default_assignment_cs201_2',
    course_id: 'default_course_cs201',
    title: 'Graph Algorithms Assignment',
    description: 'Solve problems using BFS and DFS',
    due_date: Date.now() + 12 * 24 * 60 * 60 * 1000, // 12 days from now
    estimated_minutes: 200,
  },
  {
    id: 'default_assignment_cs201_3',
    course_id: 'default_course_cs201',
    title: 'Dynamic Programming Quiz',
    description: 'Prepare for quiz on memoization and tabulation',
    due_date: Date.now() + 2 * 24 * 60 * 60 * 1000, // 2 days from now
    estimated_minutes: 150,
  },
  // CS301 assignments
  {
    id: 'default_assignment_cs301_1',
    course_id: 'default_course_cs301',
    title: 'SQL Query Practice',
    description: 'Complete 20 SQL queries covering joins, subqueries, and aggregations',
    due_date: Date.now() + 6 * 24 * 60 * 60 * 1000, // 6 days from now
    estimated_minutes: 180,
  },
  {
    id: 'default_assignment_cs301_2',
    course_id: 'default_course_cs301',
    title: 'Database Design Project',
    description: 'Design a normalized database schema for an e-commerce system',
    due_date: Date.now() + 14 * 24 * 60 * 60 * 1000, // 14 days from now
    estimated_minutes: 300,
  },
  {
    id: 'default_assignment_cs301_3',
    course_id: 'default_course_cs301',
    title: 'Normalization Exercises',
    description: 'Normalize tables to 3NF',
    due_date: Date.now() + 3 * 24 * 60 * 60 * 1000, // 3 days from now
    estimated_minutes: 120,
  },
  {
    id: 'default_assignment_cs301_4',
    course_id: 'default_course_cs301',
    title: 'Gxxyz',
    description: 'Database Systems assignment',
    due_date: Date.now() + 28 * 24 * 60 * 60 * 1000, // 28 days from now
    estimated_minutes: 150,
  },
  // CS401 assignments
  {
    id: 'default_assignment_cs401_1',
    course_id: 'default_course_cs401',
    title: 'React Component Library',
    description: 'Build a reusable component library with 10 components',
    due_date: Date.now() + 8 * 24 * 60 * 60 * 1000, // 8 days from now
    estimated_minutes: 360,
  },
  {
    id: 'default_assignment_cs401_2',
    course_id: 'default_course_cs401',
    title: 'API Integration Project',
    description: 'Create a full-stack app with REST API',
    due_date: Date.now() + 16 * 24 * 60 * 60 * 1000, // 16 days from now
    estimated_minutes: 480,
  },
  {
    id: 'default_assignment_cs401_3',
    course_id: 'default_course_cs401',
    title: 'CSS Grid Layout Practice',
    description: 'Create responsive layouts using CSS Grid',
    due_date: Date.now() + 2 * 24 * 60 * 60 * 1000, // 2 days from now
    estimated_minutes: 90,
  },
  // CS501 assignments
  {
    id: 'default_assignment_cs501_1',
    course_id: 'default_course_cs501',
    title: 'React Native Navigation',
    description: 'Implement stack and tab navigation in a mobile app',
    due_date: Date.now() + 9 * 24 * 60 * 60 * 1000, // 9 days from now
    estimated_minutes: 240,
  },
  {
    id: 'default_assignment_cs501_2',
    course_id: 'default_course_cs501',
    title: 'State Management with Redux',
    description: 'Implement Redux store and connect components',
    due_date: Date.now() + 18 * 24 * 60 * 60 * 1000, // 18 days from now
    estimated_minutes: 300,
  },
  {
    id: 'default_assignment_cs501_3',
    course_id: 'default_course_cs501',
    title: 'Mobile UI Design',
    description: 'Design and implement 5 mobile screens following Material Design',
    due_date: Date.now() + 5 * 24 * 60 * 60 * 1000, // 5 days from now
    estimated_minutes: 180,
  },
];

/**
 * Check if default data has been seeded for a user
 * @param {string} userId - Firebase user ID
 * @returns {Promise<boolean>}
 */
export async function isDataSeededForUser(userId) {
  try {
    const result = await getFirst(
      'SELECT * FROM user_data_seeded WHERE user_id = ?;',
      [userId]
    );
    return !!result;
  } catch (error) {
    console.warn('Error checking if data seeded:', error);
    return false;
  }
}

/**
 * Seed default courses and assignments for a new user
 * @param {string} userId - Firebase user ID
 * @returns {Promise<void>}
 */
export async function seedDefaultDataForUser(userId) {
  try {
    // Check if already seeded
    const alreadySeeded = await isDataSeededForUser(userId);
    if (alreadySeeded) {
      console.log('Default data already seeded for user:', userId);
      return;
    }

    console.log('Seeding default data for user:', userId);

    await transaction(async (db) => {
      const now = Date.now();

      // Insert default users (only if they don't exist)
      for (const user of DEFAULT_USERS) {
        const existing = await getFirst('SELECT id FROM users WHERE id = ?;', [user.id]);
        if (!existing) {
          const lastActive = now - Math.floor(Math.random() * 7 * 24 * 60 * 60 * 1000); // Random within last 7 days
          await db.runAsync(
            `INSERT INTO users (id, email, name, role, last_active, created_at) 
             VALUES (?, ?, ?, ?, ?, ?);`,
            [user.id, user.email, user.name, user.role, lastActive, now - 30 * 24 * 60 * 60 * 1000]
          );
        }
      }

      // Insert default courses (only if they don't exist)
      for (const course of DEFAULT_COURSES) {
        const existing = await getFirst('SELECT id FROM courses WHERE id = ?;', [course.id]);
        if (!existing) {
          await db.runAsync(
            `INSERT INTO courses (id, title, code, color, expected_hours, created_at, is_default) 
             VALUES (?, ?, ?, ?, ?, ?, 1);`,
            [course.id, course.title, course.code, course.color, course.expected_hours, now]
          );
        }
      }

      // Insert default chapters (only if they don't exist)
      for (const chapter of DEFAULT_CHAPTERS) {
        const existing = await getFirst('SELECT id FROM chapters WHERE id = ?;', [chapter.id]);
        if (!existing) {
          await db.runAsync(
            `INSERT INTO chapters (id, course_id, title, chapter_number, completed, created_at) 
             VALUES (?, ?, ?, ?, ?, ?);`,
            [chapter.id, chapter.course_id, chapter.title, chapter.chapter_number, chapter.completed, now]
          );
        }
      }

      // Insert default assignments (only if they don't exist)
      for (const assignment of DEFAULT_ASSIGNMENTS) {
        const existing = await getFirst('SELECT id FROM assignments WHERE id = ?;', [assignment.id]);
        if (!existing) {
          await db.runAsync(
            `INSERT INTO assignments (id, course_id, title, description, due_date, estimated_minutes, study_time_minutes, completed, created_at, is_default) 
             VALUES (?, ?, ?, ?, ?, ?, 0, 0, ?, 1);`,
            [
              assignment.id,
              assignment.course_id,
              assignment.title,
              assignment.description,
              assignment.due_date,
              assignment.estimated_minutes,
              now,
            ]
          );
        }

        // Create user-specific progress entry for this assignment
        const progressId = uuidv4();
        await db.runAsync(
          `INSERT OR IGNORE INTO user_assignment_progress (id, user_id, assignment_id, completed, study_time_minutes, created_at, updated_at) 
           VALUES (?, ?, ?, 0, 0, ?, ?);`,
          [progressId, userId, assignment.id, now, now]
        );
      }

      // Mark as seeded for this user
      await db.runAsync(
        'INSERT INTO user_data_seeded (user_id, seeded_at) VALUES (?, ?);',
        [userId, now]
      );
    });

    console.log('Default data seeded successfully for user:', userId);
  } catch (error) {
    console.error('Error seeding default data:', error);
    throw error;
  }
}

/**
 * Get user-specific assignment progress
 * @param {string} userId - Firebase user ID
 * @param {string} assignmentId - Assignment ID
 * @returns {Promise<Object|null>}
 */
export async function getUserAssignmentProgress(userId, assignmentId) {
  try {
    return await getFirst(
      'SELECT * FROM user_assignment_progress WHERE user_id = ? AND assignment_id = ?;',
      [userId, assignmentId]
    );
  } catch (error) {
    console.warn('Error getting user assignment progress:', error);
    return null;
  }
}

/**
 * Update user-specific assignment progress
 * @param {string} userId - Firebase user ID
 * @param {string} assignmentId - Assignment ID
 * @param {Object} updates - { completed, study_time_minutes }
 * @returns {Promise<void>}
 */
export async function updateUserAssignmentProgress(userId, assignmentId, updates) {
  try {
    const now = Date.now();
    const { completed, study_time_minutes } = updates;

    await run(
      `UPDATE user_assignment_progress 
       SET completed = COALESCE(?, completed),
           study_time_minutes = COALESCE(?, study_time_minutes),
           updated_at = ?
       WHERE user_id = ? AND assignment_id = ?;`,
      [completed, study_time_minutes, now, userId, assignmentId]
    );
  } catch (error) {
    console.error('Error updating user assignment progress:', error);
    throw error;
  }
}
