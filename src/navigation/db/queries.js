import { v4 as uuidv4 } from 'uuid';
import { getAll, getFirst, run, transaction } from './sqlite';

// ============================================
// COURSE CRUD
// ============================================

export async function insertCourse({ title, code = '', color = '#41C6C0', expected_hours = 0, is_default = 0 }) {
  const id = uuidv4();
  const created_at = Date.now();
  await run(
    `INSERT INTO courses (id, title, code, color, expected_hours, created_at, is_default) VALUES (?, ?, ?, ?, ?, ?, ?);`,
    [id, title, code, color, expected_hours, created_at, is_default]
  );
  return { id, title, code, color, expected_hours, created_at, is_default };
}

export async function updateCourse(id, { title, code = '', color = '#41C6C0', expected_hours = 0 }) {
  await run(
    `UPDATE courses SET title = ?, code = ?, color = ?, expected_hours = ? WHERE id = ?;`,
    [title, code, color, expected_hours, id]
  );
  return { id, title, code, color, expected_hours };
}

export async function deleteCourse(id) {
  await transaction(async (db) => {
    // Get all assignments for this course
    const assignments = await db.getAllAsync(`SELECT id FROM assignments WHERE course_id = ?;`, [id]);
    
    // Delete related records for each assignment
    for (const assignment of assignments) {
      await db.runAsync(`DELETE FROM user_assignment_progress WHERE assignment_id = ?;`, [assignment.id]);
      await db.runAsync(`DELETE FROM study_sessions WHERE assignment_id = ?;`, [assignment.id]);
    }
    
    // Delete study sessions related to the course
    await db.runAsync(`DELETE FROM study_sessions WHERE course_id = ?;`, [id]);
    
    // Delete chapters related to the course
    await db.runAsync(`DELETE FROM chapters WHERE course_id = ?;`, [id]);
    
    // Delete all assignments for this course
    await db.runAsync(`DELETE FROM assignments WHERE course_id = ?;`, [id]);
    
    // Finally delete the course
    await db.runAsync(`DELETE FROM courses WHERE id = ?;`, [id]);
  });
  return true;
}

export async function fetchCourseById(id) {
  return getFirst(`SELECT * FROM courses WHERE id = ?;`, [id]);
}

export async function fetchCoursesWithStats(userId = null) {
  if (userId) {
    const rows = await getAll(
      `SELECT 
        c.*,
        IFNULL(COUNT(a.id), 0) AS total_assignments,
        IFNULL(SUM(CASE WHEN COALESCE(uap.completed, a.completed) = 1 THEN 1 ELSE 0 END), 0) AS completed_assignments,
        IFNULL(SUM(COALESCE(uap.study_time_minutes, a.study_time_minutes)), 0) AS study_time_minutes
       FROM courses c
       LEFT JOIN assignments a ON a.course_id = c.id
       LEFT JOIN user_assignment_progress uap ON a.id = uap.assignment_id AND uap.user_id = ?
       GROUP BY c.id
       ORDER BY c.created_at DESC;`,
      [userId]
    );
    return rows;
  }
  
  const rows = await getAll(
    `SELECT 
      c.*,
      IFNULL(COUNT(a.id), 0) AS total_assignments,
      IFNULL(SUM(CASE WHEN a.completed = 1 THEN 1 ELSE 0 END), 0) AS completed_assignments,
      IFNULL(SUM(a.study_time_minutes), 0) AS study_time_minutes
     FROM courses c
     LEFT JOIN assignments a ON a.course_id = c.id
     GROUP BY c.id
     ORDER BY c.created_at DESC;`
  );
  return rows;
}

// Alias for backward compatibility
export async function fetchCourses() {
  return fetchCoursesWithStats();
}

// ============================================
// ASSIGNMENT CRUD
// ============================================

export async function insertAssignment({
  course_id,
  title,
  description = '',
  due_date = null,
  estimated_minutes = 0,
  is_default = 0,
}) {
  const id = uuidv4();
  const created_at = Date.now();
  const study_time_minutes = 0;
  const completed = 0;

  await run(
    `INSERT INTO assignments (
      id, course_id, title, description, due_date, 
      estimated_minutes, study_time_minutes, completed, created_at, is_default
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
    [
      id, course_id, title, description, due_date,
      estimated_minutes, study_time_minutes, completed, created_at, is_default,
    ]
  );

  return {
    id, course_id, title, description, due_date,
    estimated_minutes, study_time_minutes, completed, created_at, is_default,
  };
}

export async function updateAssignment(id, updates = {}, userId = null) {
  // If userId is provided and we're updating completed or study_time_minutes,
  // update the user_assignment_progress table instead
  if (userId && (updates.completed !== undefined || updates.study_time_minutes !== undefined)) {
    const now = Date.now();
    const progressUpdates = {};
    
    if (updates.completed !== undefined) {
      progressUpdates.completed = updates.completed;
    }
    if (updates.study_time_minutes !== undefined) {
      progressUpdates.study_time_minutes = updates.study_time_minutes;
    }

    // Check if progress entry exists
    const existing = await getFirst(
      'SELECT * FROM user_assignment_progress WHERE user_id = ? AND assignment_id = ?;',
      [userId, id]
    );

    if (existing) {
      // Update existing progress
      const setClauses = [];
      const values = [];
      
      if (progressUpdates.completed !== undefined) {
        setClauses.push('completed = ?');
        values.push(progressUpdates.completed);
      }
      if (progressUpdates.study_time_minutes !== undefined) {
        setClauses.push('study_time_minutes = ?');
        values.push(progressUpdates.study_time_minutes);
      }
      
      setClauses.push('updated_at = ?');
      values.push(now);
      values.push(userId, id);
      
      await run(
        `UPDATE user_assignment_progress SET ${setClauses.join(', ')} WHERE user_id = ? AND assignment_id = ?;`,
        values
      );
    } else {
      // Create new progress entry
      const progressId = uuidv4();
      await run(
        `INSERT INTO user_assignment_progress (id, user_id, assignment_id, completed, study_time_minutes, created_at, updated_at) 
         VALUES (?, ?, ?, ?, ?, ?, ?);`,
        [
          progressId,
          userId,
          id,
          progressUpdates.completed ?? 0,
          progressUpdates.study_time_minutes ?? 0,
          now,
          now,
        ]
      );
    }

    // Remove completed and study_time_minutes from updates for assignment table
    const assignmentUpdates = { ...updates };
    delete assignmentUpdates.completed;
    delete assignmentUpdates.study_time_minutes;

    // If there are other fields to update, update the assignment table
    if (Object.keys(assignmentUpdates).length > 0) {
      const allowedFields = ['course_id', 'title', 'description', 'due_date', 'estimated_minutes'];
      const setClauses = [];
      const values = [];

      allowedFields.forEach(field => {
        if (Object.prototype.hasOwnProperty.call(assignmentUpdates, field)) {
          setClauses.push(`${field} = ?`);
          values.push(assignmentUpdates[field]);
        }
      });

      if (setClauses.length > 0) {
        values.push(id);
        await run(`UPDATE assignments SET ${setClauses.join(', ')} WHERE id = ?;`, values);
      }
    }

    return { id, ...updates };
  }

  // Original behavior for non-user-specific updates
  const allowedFields = [
    'course_id', 'title', 'description', 'due_date',
    'estimated_minutes', 'study_time_minutes', 'completed',
  ];

  const setClauses = [];
  const values = [];

  allowedFields.forEach(field => {
    if (Object.prototype.hasOwnProperty.call(updates, field)) {
      setClauses.push(`${field} = ?`);
      values.push(updates[field]);
    }
  });

  if (setClauses.length === 0) {
    return Promise.resolve(null);
  }

  values.push(id);
  await run(`UPDATE assignments SET ${setClauses.join(', ')} WHERE id = ?;`, values);
  return { id, ...updates };
}

export async function deleteAssignment(id) {
  await transaction(async (db) => {
    // Delete related records first to avoid foreign key constraint errors
    await db.runAsync(`DELETE FROM user_assignment_progress WHERE assignment_id = ?;`, [id]);
    await db.runAsync(`DELETE FROM study_sessions WHERE assignment_id = ?;`, [id]);
    await db.runAsync(`DELETE FROM assignments WHERE id = ?;`, [id]);
  });
  return true;
}

export async function fetchAssignmentsByCourse(courseId, userId = null) {
  if (userId) {
    return getAll(
      `SELECT a.*, c.title AS course_title,
              COALESCE(uap.completed, a.completed) AS completed,
              COALESCE(uap.study_time_minutes, a.study_time_minutes) AS study_time_minutes
       FROM assignments a
       LEFT JOIN courses c ON a.course_id = c.id
       LEFT JOIN user_assignment_progress uap ON a.id = uap.assignment_id AND uap.user_id = ?
       WHERE a.course_id = ?
       ORDER BY
         CASE WHEN a.due_date IS NULL THEN 1 ELSE 0 END,
         a.due_date ASC,
         a.created_at DESC;`,
      [userId, courseId]
    );
  }
  
  return getAll(
    `SELECT a.*, c.title AS course_title
     FROM assignments a
     LEFT JOIN courses c ON a.course_id = c.id
     WHERE a.course_id = ?
     ORDER BY
       CASE WHEN a.due_date IS NULL THEN 1 ELSE 0 END,
       a.due_date ASC,
       a.created_at DESC;`,
    [courseId]
  );
}

export async function fetchAssignmentById(id, userId = null) {
  if (userId) {
    return getFirst(
      `SELECT a.*, c.title AS course_title,
              COALESCE(uap.completed, a.completed) AS completed,
              COALESCE(uap.study_time_minutes, a.study_time_minutes) AS study_time_minutes
       FROM assignments a
       LEFT JOIN courses c ON a.course_id = c.id
       LEFT JOIN user_assignment_progress uap ON a.id = uap.assignment_id AND uap.user_id = ?
       WHERE a.id = ?;`,
      [userId, id]
    );
  }
  
  return getFirst(
    `SELECT a.*, c.title AS course_title
     FROM assignments a
     LEFT JOIN courses c ON a.course_id = c.id
     WHERE a.id = ?;`,
    [id]
  );
}

export async function fetchAllAssignments(userId = null) {
  if (userId) {
    return getAll(
      `SELECT a.*, c.title AS course_title, c.code AS course_code,
              COALESCE(uap.completed, a.completed) AS completed,
              COALESCE(uap.study_time_minutes, a.study_time_minutes) AS study_time_minutes
       FROM assignments a
       LEFT JOIN courses c ON a.course_id = c.id
       LEFT JOIN user_assignment_progress uap ON a.id = uap.assignment_id AND uap.user_id = ?
       ORDER BY
         CASE WHEN a.due_date IS NULL THEN 1 ELSE 0 END,
         a.due_date ASC,
         a.created_at DESC;`,
      [userId]
    );
  }
  
  return getAll(
    `SELECT a.*, c.title AS course_title, c.code AS course_code
     FROM assignments a
     LEFT JOIN courses c ON a.course_id = c.id
     ORDER BY
       CASE WHEN a.due_date IS NULL THEN 1 ELSE 0 END,
       a.due_date ASC,
       a.created_at DESC;`
  );
}

export async function logStudyTime(assignmentId, minutesToAdd = 0) {
  const minutes = Number(minutesToAdd) || 0;

  if (minutes === 0) {
    return fetchAssignmentById(assignmentId);
  }

  await transaction(async (db) => {
    await db.runAsync(
      `UPDATE assignments
       SET study_time_minutes = IFNULL(study_time_minutes, 0) + ?
       WHERE id = ?;`,
      [minutes, assignmentId]
    );
  });

  return fetchAssignmentById(assignmentId);
}

// ============================================
// DASHBOARD STATS
// ============================================

export async function fetchDashboardStats(userId = null) {
  const now = Date.now();
  const sevenDaysFromNow = now + 7 * 24 * 60 * 60 * 1000;

  if (userId) {
    const stats = await getFirst(
      `SELECT 
        (SELECT COUNT(*) FROM courses) AS total_courses,
        (SELECT COUNT(*) FROM assignments) AS total_assignments,
        (SELECT IFNULL(SUM(COALESCE(uap.study_time_minutes, a.study_time_minutes)), 0) 
         FROM assignments a 
         LEFT JOIN user_assignment_progress uap ON a.id = uap.assignment_id AND uap.user_id = ?) AS total_study_time_minutes,
        (SELECT COUNT(*) FROM assignments a 
         LEFT JOIN user_assignment_progress uap ON a.id = uap.assignment_id AND uap.user_id = ?
         WHERE COALESCE(uap.completed, a.completed) = 1) AS completed_assignments,
        (SELECT COUNT(*) FROM assignments a 
         LEFT JOIN user_assignment_progress uap ON a.id = uap.assignment_id AND uap.user_id = ?
         WHERE COALESCE(uap.completed, a.completed) = 0) AS pending_assignments;`,
      [userId, userId, userId]
    );

    const upcomingDeadlines = await getAll(
      `SELECT a.*, c.title AS course_title, c.code AS course_code,
              COALESCE(uap.completed, a.completed) AS completed,
              COALESCE(uap.study_time_minutes, a.study_time_minutes) AS study_time_minutes
       FROM assignments a
       LEFT JOIN courses c ON a.course_id = c.id
       LEFT JOIN user_assignment_progress uap ON a.id = uap.assignment_id AND uap.user_id = ?
       WHERE a.due_date IS NOT NULL
         AND a.due_date >= ?
         AND a.due_date <= ?
         AND COALESCE(uap.completed, a.completed) = 0
       ORDER BY a.due_date ASC
       LIMIT 10;`,
      [userId, now, sevenDaysFromNow]
    );

    const completionRate = stats.total_assignments > 0
      ? Math.round((stats.completed_assignments / stats.total_assignments) * 100)
      : 0;

    return {
      total_courses: stats.total_courses || 0,
      total_assignments: stats.total_assignments || 0,
      total_study_time_minutes: stats.total_study_time_minutes || 0,
      completed_assignments: stats.completed_assignments || 0,
      pending_assignments: stats.pending_assignments || 0,
      completion_rate: completionRate,
      upcoming_deadlines: upcomingDeadlines || [],
    };
  }

  const stats = await getFirst(
    `SELECT 
      (SELECT COUNT(*) FROM courses) AS total_courses,
      (SELECT COUNT(*) FROM assignments) AS total_assignments,
      (SELECT IFNULL(SUM(study_time_minutes), 0) FROM assignments) AS total_study_time_minutes,
      (SELECT COUNT(*) FROM assignments WHERE completed = 1) AS completed_assignments,
      (SELECT COUNT(*) FROM assignments WHERE completed = 0) AS pending_assignments;`
  );

  const upcomingDeadlines = await getAll(
    `SELECT a.*, c.title AS course_title, c.code AS course_code
     FROM assignments a
     LEFT JOIN courses c ON a.course_id = c.id
     WHERE a.due_date IS NOT NULL
       AND a.due_date >= ?
       AND a.due_date <= ?
       AND a.completed = 0
     ORDER BY a.due_date ASC
     LIMIT 10;`,
    [now, sevenDaysFromNow]
  );

  const completionRate = stats.total_assignments > 0
    ? Math.round((stats.completed_assignments / stats.total_assignments) * 100)
    : 0;

  return {
    total_courses: stats.total_courses || 0,
    total_assignments: stats.total_assignments || 0,
    total_study_time_minutes: stats.total_study_time_minutes || 0,
    completed_assignments: stats.completed_assignments || 0,
    pending_assignments: stats.pending_assignments || 0,
    completion_rate: completionRate,
    upcoming_deadlines: upcomingDeadlines || [],
  };
}

// ============================================
// REMINDERS CRUD
// ============================================

export async function insertReminder({ title, due_date }) {
  const id = uuidv4();
  const created_at = Date.now();
  await run(
    `INSERT INTO reminders (id, title, due_date, created_at) VALUES (?, ?, ?, ?);`,
    [id, title, due_date, created_at]
  );
  return { id, title, due_date, created_at };
}

export async function updateReminder(id, { title, due_date }) {
  await run(
    `UPDATE reminders SET title = ?, due_date = ? WHERE id = ?;`,
    [title, due_date, id]
  );
  return { id, title, due_date };
}

export async function deleteReminder(id) {
  await run(`DELETE FROM reminders WHERE id = ?;`, [id]);
  return true;
}

export async function fetchReminderById(id) {
  return getFirst(`SELECT * FROM reminders WHERE id = ?;`, [id]);
}

export async function fetchAllReminders() {
  return getAll(
    `SELECT * FROM reminders
     ORDER BY
       CASE WHEN due_date IS NULL THEN 1 ELSE 0 END,
       due_date ASC,
       created_at DESC;`
  );
}

export async function fetchUpcomingReminders(days = 7) {
  const now = Date.now();
  const futureDate = now + days * 24 * 60 * 60 * 1000;
  return getAll(
    `SELECT * FROM reminders
     WHERE due_date IS NOT NULL
       AND due_date >= ?
       AND due_date <= ?
     ORDER BY due_date ASC;`,
    [now, futureDate]
  );
}

// ============================================
// CHAPTERS CRUD
// ============================================

export async function insertChapter({ course_id, title, chapter_number = null }) {
  const id = uuidv4();
  const created_at = Date.now();
  await run(
    `INSERT INTO chapters (id, course_id, title, chapter_number, completed, created_at) VALUES (?, ?, ?, ?, 0, ?);`,
    [id, course_id, title, chapter_number, created_at]
  );
  return { id, course_id, title, chapter_number, completed: 0, created_at };
}

export async function updateChapter(id, { title, chapter_number, completed }) {
  const updates = [];
  const values = [];
  
  if (title !== undefined) {
    updates.push('title = ?');
    values.push(title);
  }
  if (chapter_number !== undefined) {
    updates.push('chapter_number = ?');
    values.push(chapter_number);
  }
  if (completed !== undefined) {
    updates.push('completed = ?');
    values.push(completed);
  }
  
  if (updates.length === 0) return null;
  
  values.push(id);
  await run(`UPDATE chapters SET ${updates.join(', ')} WHERE id = ?;`, values);
  return { id, title, chapter_number, completed };
}

export async function deleteChapter(id) {
  await run(`DELETE FROM chapters WHERE id = ?;`, [id]);
  return true;
}

export async function fetchChaptersByCourse(courseId) {
  return getAll(
    `SELECT * FROM chapters WHERE course_id = ? ORDER BY chapter_number ASC, created_at ASC;`,
    [courseId]
  );
}

export async function fetchChapterStats(courseId) {
  return getFirst(
    `SELECT 
      COUNT(*) as total_chapters,
      SUM(CASE WHEN completed = 1 THEN 1 ELSE 0 END) as completed_chapters,
      SUM(CASE WHEN completed = 0 THEN 1 ELSE 0 END) as pending_chapters
     FROM chapters WHERE course_id = ?;`,
    [courseId]
  );
}

// ============================================
// USERS CRUD
// ============================================

export async function insertUser({ email, name = '', role = 'student' }) {
  const id = uuidv4();
  const created_at = Date.now();
  const last_active = created_at;
  
  await run(
    `INSERT INTO users (id, email, name, role, last_active, created_at) VALUES (?, ?, ?, ?, ?, ?);`,
    [id, email, name, role, last_active, created_at]
  );
  return { id, email, name, role, last_active, created_at };
}

export async function updateUserLastActive(userId) {
  const last_active = Date.now();
  await run(`UPDATE users SET last_active = ? WHERE id = ?;`, [last_active, userId]);
  return last_active;
}

export async function fetchAllUsers() {
  return getAll(`SELECT * FROM users ORDER BY created_at DESC;`);
}

export async function fetchUserById(id) {
  return getFirst(`SELECT * FROM users WHERE id = ?;`, [id]);
}

export async function fetchUserByEmail(email) {
  return getFirst(`SELECT * FROM users WHERE email = ?;`, [email]);
}

// ============================================
// ADMIN DASHBOARD STATS
// ============================================

export async function fetchAdminDashboardStats() {
  const now = Date.now();
  const sevenDaysAgo = now - 7 * 24 * 60 * 60 * 1000;
  
  // Get KPIs
  const kpis = await getFirst(`
    SELECT 
      (SELECT COUNT(*) FROM users WHERE role = 'student') as total_students,
      (SELECT COUNT(*) FROM users WHERE role = 'student' AND last_active >= ?) as active_students,
      (SELECT COUNT(*) FROM assignments WHERE due_date < ? AND completed = 0) as overdue_assignments
    `, [sevenDaysAgo, now]);
  
  // Calculate average course completion
  const completionStats = await getFirst(`
    SELECT 
      COUNT(*) as total_courses,
      AVG(
        CASE 
          WHEN total_chapters > 0 THEN (completed_chapters * 100.0 / total_chapters)
          ELSE 0
        END
      ) as avg_completion
    FROM (
      SELECT 
        c.id,
        COUNT(ch.id) as total_chapters,
        SUM(CASE WHEN ch.completed = 1 THEN 1 ELSE 0 END) as completed_chapters
      FROM courses c
      LEFT JOIN chapters ch ON c.id = ch.course_id
      GROUP BY c.id
    )
  `);
  
  return {
    total_students: kpis?.total_students || 0,
    active_students: kpis?.active_students || 0,
    avg_course_completion: Math.round(completionStats?.avg_completion || 0),
    overdue_assignments: kpis?.overdue_assignments || 0,
  };
}

export async function fetchCourseCompletionSummary() {
  return getAll(`
    SELECT 
      c.id,
      c.title,
      c.code,
      c.color,
      COUNT(ch.id) as total_chapters,
      SUM(CASE WHEN ch.completed = 1 THEN 1 ELSE 0 END) as completed_chapters,
      SUM(CASE WHEN ch.completed = 0 THEN 1 ELSE 0 END) as pending_chapters,
      CASE 
        WHEN COUNT(ch.id) > 0 THEN ROUND((SUM(CASE WHEN ch.completed = 1 THEN 1 ELSE 0 END) * 100.0 / COUNT(ch.id)))
        ELSE 0
      END as completion_percentage
    FROM courses c
    LEFT JOIN chapters ch ON c.id = ch.course_id
    GROUP BY c.id
    ORDER BY c.title ASC
  `);
}

export async function fetchWeeklyCompletionTrend() {
  const trends = [];
  
  for (let i = 6; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const dayStart = new Date(date.setHours(0, 0, 0, 0)).getTime();
    const dayEnd = new Date(date.setHours(23, 59, 59, 999)).getTime();
    
    const completed = await getFirst(`
      SELECT COUNT(*) as count
      FROM chapters
      WHERE completed = 1 
      AND created_at >= ? 
      AND created_at <= ?
    `, [dayStart, dayEnd]);
    
    trends.push({
      day: i === 0 ? 'Today' : date.toLocaleDateString('en-US', { weekday: 'short' }),
      date: dayStart,
      count: completed?.count || 0,
    });
  }
  
  return trends;
}

export async function fetchCompletionChartData() {
  return getAll(`
    SELECT 
      c.title,
      COUNT(ch.id) as total_chapters,
      SUM(CASE WHEN ch.completed = 1 THEN 1 ELSE 0 END) as completed_chapters,
      SUM(CASE WHEN ch.completed = 0 THEN 1 ELSE 0 END) as pending_chapters
    FROM courses c
    LEFT JOIN chapters ch ON c.id = ch.course_id
    GROUP BY c.id
    ORDER BY c.title ASC
    LIMIT 5
  `);
}
