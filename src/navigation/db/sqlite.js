/**
 * sqlite.js - Database Configuration and Initialization
 * 
 * This file manages the SQLite database for LearnTrack Pro.
 * It creates all necessary tables and provides helper functions for database operations.
 */

// Import Expo's SQLite library for database operations
import { openDatabaseAsync } from 'expo-sqlite';

// Global variable to store database promise (singleton pattern)
// This ensures we only open the database connection once
let dbPromise;

/**
 * getDatabase - Get or create database connection
 * 
 * Uses singleton pattern to ensure only one database connection exists.
 * @returns {Promise<Database>} Database instance
 */
async function getDatabase() {
  // If database hasn't been opened yet, open it
  if (!dbPromise) {
    // Open database file named 'learntrack.db'
    // This creates the file if it doesn't exist
    dbPromise = openDatabaseAsync('learntrack.db');
  }
  // Return the database promise
  return dbPromise;
}

/**
 * initDB - Initialize Database Schema
 * 
 * Creates all tables needed for the application.
 * Safe to call multiple times (uses IF NOT EXISTS).
 * 
 * @returns {Promise<Database>} Initialized database instance
 */
export async function initDB() {
  // Get database connection
  const db = await getDatabase();
  
  // Execute SQL to create all tables
  await db.execAsync(`
    -- Enable foreign key constraints for data integrity
    PRAGMA foreign_keys = ON;
    
    -- COURSES TABLE
    -- Stores course information (e.g., "Mathematics", "Physics")
    CREATE TABLE IF NOT EXISTS courses (
      id TEXT PRIMARY KEY,              -- Unique identifier (UUID)
      title TEXT NOT NULL,              -- Course name (required)
      code TEXT,                        -- Course code (e.g., "MATH101")
      color TEXT,                       -- Color for UI display
      expected_hours INTEGER,           -- Expected study hours per week
      created_at INTEGER                -- Timestamp when created
    );
    
    -- ASSIGNMENTS TABLE
    -- Stores assignments/tasks for each course
    CREATE TABLE IF NOT EXISTS assignments (
      id TEXT PRIMARY KEY,              -- Unique identifier (UUID)
      course_id TEXT NOT NULL,          -- Links to courses table
      title TEXT NOT NULL,              -- Assignment name (required)
      description TEXT,                 -- Assignment details
      due_date INTEGER,                 -- Due date (Unix timestamp)
      estimated_minutes INTEGER,        -- Estimated time to complete
      study_time_minutes INTEGER DEFAULT 0,  -- Actual time spent
      completed INTEGER DEFAULT 0,      -- 0 = pending, 1 = done
      priority TEXT DEFAULT 'medium',   -- Priority level
      created_at INTEGER,               -- Timestamp when created
      FOREIGN KEY(course_id) REFERENCES courses(id)  -- Ensures course exists
    );
    
    -- REMINDERS TABLE
    -- Stores custom reminders created by users
    CREATE TABLE IF NOT EXISTS reminders (
      id TEXT PRIMARY KEY,              -- Unique identifier (UUID)
      title TEXT NOT NULL,              -- Reminder text (required)
      due_date INTEGER,                 -- When to remind (Unix timestamp)
      created_at INTEGER                -- Timestamp when created
    );
    
    -- STUDY_SESSIONS TABLE
    -- Tracks study timer sessions
    CREATE TABLE IF NOT EXISTS study_sessions (
      id TEXT PRIMARY KEY,              -- Unique identifier (UUID)
      assignment_id TEXT,               -- Optional: linked assignment
      course_id TEXT,                   -- Optional: linked course
      start_time INTEGER NOT NULL,      -- Session start (Unix timestamp)
      end_time INTEGER,                 -- Session end (Unix timestamp)
      duration_minutes INTEGER,         -- Total duration in minutes
      session_type TEXT DEFAULT 'study', -- Type: 'study', 'break', etc.
      notes TEXT,                       -- Optional notes
      created_at INTEGER,               -- Timestamp when created
      FOREIGN KEY(assignment_id) REFERENCES assignments(id),
      FOREIGN KEY(course_id) REFERENCES courses(id)
    );
    
    -- STUDY_GOALS TABLE
    -- Stores user-defined study goals
    CREATE TABLE IF NOT EXISTS study_goals (
      id TEXT PRIMARY KEY,              -- Unique identifier (UUID)
      title TEXT NOT NULL,              -- Goal name (required)
      description TEXT,                 -- Goal details
      target_hours INTEGER NOT NULL,    -- Target hours to achieve
      current_hours INTEGER DEFAULT 0,  -- Progress so far
      deadline INTEGER,                 -- Goal deadline (Unix timestamp)
      completed INTEGER DEFAULT 0,      -- 0 = in progress, 1 = achieved
      created_at INTEGER                -- Timestamp when created
    );
    
    -- STUDY_STREAKS TABLE
    -- Tracks daily study streaks
    CREATE TABLE IF NOT EXISTS study_streaks (
      id TEXT PRIMARY KEY,              -- Unique identifier (UUID)
      date TEXT NOT NULL UNIQUE,        -- Date (YYYY-MM-DD format)
      study_minutes INTEGER DEFAULT 0,  -- Total minutes studied that day
      sessions_count INTEGER DEFAULT 0, -- Number of sessions that day
      created_at INTEGER                -- Timestamp when created
    );
    
    -- USER_ASSIGNMENT_PROGRESS TABLE
    -- Tracks per-user progress on assignments (for multi-user support)
    CREATE TABLE IF NOT EXISTS user_assignment_progress (
      id TEXT PRIMARY KEY,              -- Unique identifier (UUID)
      user_id TEXT NOT NULL,            -- Firebase user ID
      assignment_id TEXT NOT NULL,      -- Links to assignments table
      completed INTEGER DEFAULT 0,      -- User's completion status
      study_time_minutes INTEGER DEFAULT 0,  -- User's study time
      created_at INTEGER,               -- Timestamp when created
      updated_at INTEGER,               -- Timestamp when last updated
      UNIQUE(user_id, assignment_id),   -- One record per user per assignment
      FOREIGN KEY(assignment_id) REFERENCES assignments(id)
    );
    
    -- USER_DATA_SEEDED TABLE
    -- Tracks which users have had sample data imported
    CREATE TABLE IF NOT EXISTS user_data_seeded (
      user_id TEXT PRIMARY KEY,         -- Firebase user ID
      seeded_at INTEGER NOT NULL        -- When sample data was imported
    );
    
    -- CHAPTERS TABLE
    -- Stores course chapters/modules
    CREATE TABLE IF NOT EXISTS chapters (
      id TEXT PRIMARY KEY,              -- Unique identifier (UUID)
      course_id TEXT NOT NULL,          -- Links to courses table
      title TEXT NOT NULL,              -- Chapter name (required)
      chapter_number INTEGER,           -- Chapter order/number
      completed INTEGER DEFAULT 0,      -- 0 = not done, 1 = completed
      created_at INTEGER,               -- Timestamp when created
      FOREIGN KEY(course_id) REFERENCES courses(id)
    );
    
    -- USERS TABLE
    -- Stores user information from Firebase Auth
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,              -- Firebase user ID
      email TEXT UNIQUE NOT NULL,       -- User email (required, unique)
      name TEXT,                        -- User display name
      role TEXT DEFAULT 'student',      -- Role: 'student' or 'admin'
      last_active INTEGER,              -- Last activity timestamp
      created_at INTEGER                -- Timestamp when created
    );
  `);
  
  // DATABASE MIGRATIONS
  // Add new columns to existing tables (for app updates)
  // These try-catch blocks allow safe migration without breaking existing data
  
  // Migration 1: Add is_default flag to courses
  try {
    await db.execAsync(`ALTER TABLE courses ADD COLUMN is_default INTEGER DEFAULT 0;`);
    console.log('Added is_default column to courses');
  } catch (e) {
    // Column already exists, ignore error
  }
  
  // Migration 2: Add is_default flag to assignments
  try {
    await db.execAsync(`ALTER TABLE assignments ADD COLUMN is_default INTEGER DEFAULT 0;`);
    console.log('Added is_default column to assignments');
  } catch (e) {
    // Column already exists, ignore error
  }
  
  // Migration 3: Add updated_at timestamp to assignments
  try {
    await db.execAsync(`ALTER TABLE assignments ADD COLUMN updated_at INTEGER;`);
    console.log('Added updated_at column to assignments');
  } catch (e) {
    // Column already exists, ignore error
  }
  
  console.log('DB initialized');
  return db;
}

/**
 * run - Execute SQL statement (INSERT, UPDATE, DELETE)
 * 
 * Used for operations that modify data.
 * 
 * @param {string} statement - SQL statement to execute
 * @param {Array} params - Parameters to bind (prevents SQL injection)
 * @returns {Promise<Object>} Result with lastInsertRowId, changes, etc.
 * 
 * Example: run('INSERT INTO courses (id, title) VALUES (?, ?)', ['123', 'Math'])
 */
export async function run(statement, params = []) {
  const db = await getDatabase();
  return db.runAsync(statement, params);
}

/**
 * getAll - Execute SELECT query and return all rows
 * 
 * Used for fetching multiple records.
 * 
 * @param {string} statement - SQL SELECT statement
 * @param {Array} params - Parameters to bind
 * @returns {Promise<Array>} Array of result rows
 * 
 * Example: getAll('SELECT * FROM courses WHERE id = ?', ['123'])
 */
export async function getAll(statement, params = []) {
  const db = await getDatabase();
  return db.getAllAsync(statement, params);
}

/**
 * getFirst - Execute SELECT query and return first row
 * 
 * Convenience function for fetching a single record.
 * 
 * @param {string} statement - SQL SELECT statement
 * @param {Array} params - Parameters to bind
 * @returns {Promise<Object|null>} First row or null if no results
 * 
 * Example: getFirst('SELECT * FROM courses WHERE id = ?', ['123'])
 */
export async function getFirst(statement, params = []) {
  // Get all rows
  const rows = await getAll(statement, params);
  // Return first row or null if empty
  return rows[0] ?? null;
}

/**
 * transaction - Execute multiple operations atomically
 * 
 * Ensures all operations succeed or all fail (rollback).
 * Useful for operations that must happen together.
 * 
 * @param {Function} fn - Async function that receives database instance
 * @returns {Promise<void>}
 * 
 * Example:
 * transaction(async (db) => {
 *   await db.runAsync('DELETE FROM assignments WHERE course_id = ?', [courseId]);
 *   await db.runAsync('DELETE FROM courses WHERE id = ?', [courseId]);
 * });
 */
export async function transaction(fn) {
  const db = await getDatabase();
  // withTransactionAsync automatically commits or rolls back
  return db.withTransactionAsync(async () => {
    await fn(db);
  });
}

/*
 * KEY POINTS:
 * 
 * 1. DATABASE STRUCTURE:
 *    - 10 tables total covering courses, assignments, study tracking, and users
 *    - Uses foreign keys to maintain data integrity
 *    - Timestamps stored as Unix time (milliseconds since 1970)
 * 
 * 2. SINGLETON PATTERN:
 *    - Only one database connection is created and reused
 *    - Prevents multiple connections and potential conflicts
 * 
 * 3. DATA TYPES:
 *    - TEXT: Strings (IDs, names, descriptions)
 *    - INTEGER: Numbers (timestamps, counts, flags)
 *    - No BOOLEAN type: Use INTEGER (0 = false, 1 = true)
 * 
 * 4. PRIMARY KEYS:
 *    - All tables use TEXT primary keys (UUIDs)
 *    - UUIDs generated using 'uuid' library
 * 
 * 5. FOREIGN KEYS:
 *    - Enabled with PRAGMA foreign_keys = ON
 *    - Ensures referential integrity (can't delete course with assignments)
 * 
 * 6. MIGRATIONS:
 *    - ALTER TABLE statements add new columns safely
 *    - Try-catch prevents errors if column already exists
 *    - Allows app updates without data loss
 * 
 * 7. HELPER FUNCTIONS:
 *    - run(): For INSERT, UPDATE, DELETE
 *    - getAll(): For SELECT (multiple rows)
 *    - getFirst(): For SELECT (single row)
 *    - transaction(): For atomic operations
 * 
 * 8. SECURITY:
 *    - Parameterized queries prevent SQL injection
 *    - Always use params array, never string concatenation
 * 
 * 9. MULTI-USER SUPPORT:
 *    - user_assignment_progress tracks per-user data
 *    - users table stores Firebase Auth information
 *    - Allows multiple users with separate progress
 * 
 * 10. SAMPLE DATA:
 *     - is_default flag marks imported sample data
 *     - user_data_seeded prevents duplicate imports
 *     - Allows clearing sample data without affecting user data
 */
