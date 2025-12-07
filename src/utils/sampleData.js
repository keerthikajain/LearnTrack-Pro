// File: src/utils/sampleData.js
// Sample data importer for LearnTrack Pro

import {
    insertAssignment,
    insertCourse,
    updateAssignment,
} from '../navigation/db/queries';
import { getAll, run } from '../navigation/db/sqlite';

/**
 * Sample courses data
 */
const sampleCourses = [
  {
    title: 'Introduction to Computer Science',
    code: 'CS101',
    color: '#41C6C0',
    expected_hours: 10,
  },
  {
    title: 'Data Structures and Algorithms',
    code: 'CS201',
    color: '#0E9FA1',
    expected_hours: 12,
  },
  {
    title: 'Database Systems',
    code: 'CS301',
    color: '#FFE9A3',
    expected_hours: 8,
  },
  {
    title: 'Web Development',
    code: 'CS401',
    color: '#FF9EA6',
    expected_hours: 15,
  },
  {
    title: 'Mobile App Development',
    code: 'CS501',
    color: '#41C6C0',
    expected_hours: 14,
  },
];

/**
 * Sample assignments data (will be linked to courses by code)
 */
const sampleAssignments = [
  // CS101 assignments
  {
    code: 'CS101',
    title: 'Complete Chapter 1 Exercises',
    description: 'Read chapter 1 and complete all practice problems',
    due_date: Date.now() + 7 * 24 * 60 * 60 * 1000, // 7 days from now
    estimated_minutes: 120,
    study_time_minutes: 45,
    completed: 0,
  },
  {
    code: 'CS101',
    title: 'Midterm Project Proposal',
    description: 'Submit a 2-page proposal for your midterm project',
    due_date: Date.now() + 14 * 24 * 60 * 60 * 1000, // 14 days from now
    estimated_minutes: 180,
    study_time_minutes: 0,
    completed: 0,
  },
  {
    code: 'CS101',
    title: 'Lab Assignment 3',
    description: 'Implement basic sorting algorithms',
    due_date: Date.now() - 2 * 24 * 60 * 60 * 1000, // 2 days ago (completed)
    estimated_minutes: 90,
    study_time_minutes: 90,
    completed: 1,
  },
  // CS201 assignments
  {
    code: 'CS201',
    title: 'Binary Tree Implementation',
    description: 'Implement a binary search tree with insert, delete, and search operations',
    due_date: Date.now() + 10 * 24 * 60 * 60 * 1000,
    estimated_minutes: 240,
    study_time_minutes: 180,
    completed: 0,
  },
  {
    code: 'CS201',
    title: 'Graph Algorithms Assignment',
    description: 'Solve problems using BFS and DFS',
    due_date: Date.now() + 17 * 24 * 60 * 60 * 1000,
    estimated_minutes: 200,
    study_time_minutes: 0,
    completed: 0,
  },
  {
    code: 'CS201',
    title: 'Dynamic Programming Quiz',
    description: 'Prepare for quiz on memoization and tabulation',
    due_date: Date.now() - 1 * 24 * 60 * 60 * 1000, // 1 day ago (completed)
    estimated_minutes: 150,
    study_time_minutes: 150,
    completed: 1,
  },
  // CS301 assignments
  {
    code: 'CS301',
    title: 'SQL Query Practice',
    description: 'Complete 20 SQL queries covering joins, subqueries, and aggregations',
    due_date: Date.now() + 11 * 24 * 60 * 60 * 1000,
    estimated_minutes: 180,
    study_time_minutes: 120,
    completed: 0,
  },
  {
    code: 'CS301',
    title: 'Database Design Project',
    description: 'Design a normalized database schema for an e-commerce system',
    due_date: Date.now() + 18 * 24 * 60 * 60 * 1000,
    estimated_minutes: 300,
    study_time_minutes: 0,
    completed: 0,
  },
  {
    code: 'CS301',
    title: 'Normalization Exercises',
    description: 'Normalize tables to 3NF',
    due_date: Date.now() - 3 * 24 * 60 * 60 * 1000, // 3 days ago (completed)
    estimated_minutes: 120,
    study_time_minutes: 120,
    completed: 1,
  },
  // CS401 assignments
  {
    code: 'CS401',
    title: 'React Component Library',
    description: 'Build a reusable component library with 10 components',
    due_date: Date.now() + 12 * 24 * 60 * 60 * 1000,
    estimated_minutes: 360,
    study_time_minutes: 200,
    completed: 0,
  },
  {
    code: 'CS401',
    title: 'API Integration Project',
    description: 'Create a full-stack app with REST API',
    due_date: Date.now() + 19 * 24 * 60 * 60 * 1000,
    estimated_minutes: 480,
    study_time_minutes: 0,
    completed: 0,
  },
  {
    code: 'CS401',
    title: 'CSS Grid Layout Practice',
    description: 'Create responsive layouts using CSS Grid',
    due_date: Date.now() - 4 * 24 * 60 * 60 * 1000, // 4 days ago (completed)
    estimated_minutes: 90,
    study_time_minutes: 90,
    completed: 1,
  },
  // CS501 assignments
  {
    code: 'CS501',
    title: 'React Native Navigation',
    description: 'Implement stack and tab navigation in a mobile app',
    due_date: Date.now() + 13 * 24 * 60 * 60 * 1000,
    estimated_minutes: 240,
    study_time_minutes: 100,
    completed: 0,
  },
  {
    code: 'CS501',
    title: 'State Management with Redux',
    description: 'Implement Redux store and connect components',
    due_date: Date.now() + 20 * 24 * 60 * 60 * 1000,
    estimated_minutes: 300,
    study_time_minutes: 0,
    completed: 0,
  },
  {
    code: 'CS501',
    title: 'Mobile UI Design',
    description: 'Design and implement 5 mobile screens following Material Design',
    due_date: Date.now() - 5 * 24 * 60 * 60 * 1000, // 5 days ago (completed)
    estimated_minutes: 180,
    study_time_minutes: 180,
    completed: 1,
  },
];

/**
 * Import sample data into the database
 * Prevents duplicates by checking if courses already exist
 * @returns {Promise<{success: boolean, message: string, imported: {courses: number, assignments: number}}>}
 */
export async function importSampleData() {
  try {
    // Check if sample data already exists
    const existingSampleCourses = await getAll('SELECT * FROM courses WHERE is_default = 1;');
    if (existingSampleCourses && existingSampleCourses.length > 0) {
      return {
        success: false,
        message: 'Sample data already imported. Use "Clear Sample Data" first if you want to re-import.',
        imported: { courses: 0, assignments: 0 },
      };
    }

    const courseIdMap = {};
    let importedCourses = 0;
    let importedAssignments = 0;

    // Insert courses
    for (const courseData of sampleCourses) {
      try {
        const result = await insertCourse({
          ...courseData,
          is_default: 1  // Mark as sample data
        });
        courseIdMap[courseData.code] = result.id;
        importedCourses++;
      } catch (err) {
        console.warn('insertCourse error for', courseData.code, err);
      }
    }

    // Insert assignments
    for (const assignmentData of sampleAssignments) {
      const courseId = courseIdMap[assignmentData.code];
      if (courseId) {
        try {
          const assignment = await insertAssignment({
            course_id: courseId,
            title: assignmentData.title,
            description: assignmentData.description,
            due_date: assignmentData.due_date,
            estimated_minutes: assignmentData.estimated_minutes,
            is_default: 1  // Mark as sample data
          });

          // Update study time and completion status if needed
          if (assignmentData.study_time_minutes > 0 || assignmentData.completed) {
            await updateAssignment(assignment.id, {
              study_time_minutes: assignmentData.study_time_minutes,
              completed: assignmentData.completed,
            });
          }

          importedAssignments++;
        } catch (err) {
          console.warn('insertAssignment error for', assignmentData.title, err);
        }
      }
    }

    return {
      success: true,
      message: `Successfully imported ${importedCourses} courses and ${importedAssignments} assignments.`,
      imported: { courses: importedCourses, assignments: importedAssignments },
    };
  } catch (error) {
    console.warn('importSampleData error', error);
    return {
      success: false,
      message: `Failed to import sample data: ${error.message}`,
      imported: { courses: 0, assignments: 0 },
    };
  }
}

/**
 * Clear only sample data (courses and assignments marked as is_default = 1)
 * Preserves user-created data like goals, custom courses, and custom assignments
 * Deletes in correct order to respect foreign key constraints
 * @returns {Promise<{success: boolean, message: string}>}
 */
export async function clearSampleData() {
  try {
    // Get IDs of sample assignments and courses
    const sampleAssignments = await run('SELECT id FROM assignments WHERE is_default = 1;');
    const sampleCourses = await run('SELECT id FROM courses WHERE is_default = 1;');
    
    // Delete in order to respect foreign key constraints
    // 1. Delete user_assignment_progress for sample assignments only
    await run('DELETE FROM user_assignment_progress WHERE assignment_id IN (SELECT id FROM assignments WHERE is_default = 1);');
    
    // 2. Delete study_sessions for sample assignments and courses only
    await run('DELETE FROM study_sessions WHERE assignment_id IN (SELECT id FROM assignments WHERE is_default = 1) OR course_id IN (SELECT id FROM courses WHERE is_default = 1);');
    
    // 3. Delete sample assignments only
    await run('DELETE FROM assignments WHERE is_default = 1;');
    
    // 4. Delete chapters for sample courses only
    await run('DELETE FROM chapters WHERE course_id IN (SELECT id FROM courses WHERE is_default = 1);');
    
    // 5. Delete sample courses only
    await run('DELETE FROM courses WHERE is_default = 1;');
    
    // Note: study_goals, reminders, and study_streaks are never deleted as they're always user-created
    
    return {
      success: true,
      message: 'Sample data cleared. Your goals and custom courses/assignments are preserved.',
    };
  } catch (error) {
    console.warn('clearSampleData error', error);
    return {
      success: false,
      message: `Failed to clear sample data: ${error.message}`,
    };
  }
}

