import { getAll, getFirst, run, transaction } from './sqlite';
import { v4 as uuidv4 } from 'uuid';

export async function insertAssignment({
  course_id,
  title,
  description = '',
  due_date = null,
  estimated_minutes = 0,
}) {
  const id = uuidv4();
  const created_at = Date.now();
  const study_time_minutes = 0;
  const completed = 0;

  await run(
    `INSERT INTO assignments (
      id,
      course_id,
      title,
      description,
      due_date,
      estimated_minutes,
      study_time_minutes,
      completed,
      created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);`,
    [
      id,
      course_id,
      title,
      description,
      due_date,
      estimated_minutes,
      study_time_minutes,
      completed,
      created_at,
    ]
  );

  return {
    id,
    course_id,
    title,
    description,
    due_date,
    estimated_minutes,
    study_time_minutes,
    completed,
    created_at,
  };
}

export async function updateAssignment(id, updates = {}) {
  const allowedFields = [
    'course_id',
    'title',
    'description',
    'due_date',
    'estimated_minutes',
    'study_time_minutes',
    'completed',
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

  await run(
    `UPDATE assignments SET ${setClauses.join(', ')} WHERE id = ?;`,
    values
  );
  return { id, ...updates };
}

export async function deleteAssignment(id) {
  await run(`DELETE FROM assignments WHERE id = ?;`, [id]);
  return true;
}

export function fetchAssignmentsByCourse(courseId) {
  return getAll(
    `SELECT *
     FROM assignments
     WHERE course_id = ?
     ORDER BY
       CASE WHEN due_date IS NULL THEN 1 ELSE 0 END,
       due_date ASC,
       created_at DESC;`,
    [courseId]
  );
}

export function fetchAssignmentById(id) {
  return getFirst(`SELECT * FROM assignments WHERE id = ? LIMIT 1;`, [id]);
}

export async function logStudyTime(id, minutesToAdd = 0) {
  const minutes = Number(minutesToAdd) || 0;

  if (minutes === 0) {
    return fetchAssignmentById(id);
  }

  await transaction(async (db) => {
    await db.runAsync(
      `UPDATE assignments
       SET study_time_minutes = IFNULL(study_time_minutes, 0) + ?
       WHERE id = ?;`,
      [minutes, id]
    );
  });

  return fetchAssignmentById(id);
}

