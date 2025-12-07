import { useContext, useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { Button, Card, Divider, Text, Title } from 'react-native-paper';
import { useCurrentUser } from '../../context/UserContext';
import { useColors } from '../../hooks/useColors';
import { formatCount } from '../../utils/formatters';
import { fetchAssignmentsByCourse, fetchCourseById } from '../db/queries';
import { UserRoleContext } from '../UserRoleContext';

export default function CourseDetailScreen({ route, navigation }) {
  const COLORS = useColors();

  const styles = StyleSheet.create({
    container: { flex: 1 },
    scrollContent: { padding: 16, paddingBottom: 40 },
    card: {
      borderRadius: 16,
      elevation: 2,
      backgroundColor: COLORS.surface,
      marginBottom: 12,
    },
    title: {
      fontWeight: '700',
      fontSize: 22,
      color: COLORS.strong,
      marginBottom: 8,
    },
    meta: {
      color: COLORS.muted,
      marginBottom: 6,
      fontSize: 14,
    },
    statsContainer: {
      flexDirection: 'row',
      justifyContent: 'space-around',
      marginTop: 16,
      marginBottom: 16,
      paddingTop: 16,
      borderTopWidth: 1,
      borderTopColor: COLORS.divider,
    },
    statItem: {
      alignItems: 'center',
    },
    statValue: {
      fontSize: 20,
      fontWeight: '700',
      color: COLORS.primary,
      marginBottom: 4,
    },
    statLabel: {
      fontSize: 12,
      color: COLORS.muted,
    },
    buttons: {
      marginTop: 16,
      flexDirection: 'row',
      gap: 12,
    },
    button: {
      flex: 1,
      borderRadius: 999,
    },
    sectionTitle: {
      fontSize: 18,
      fontWeight: '700',
      color: COLORS.strong,
      marginBottom: 8,
    },
    assignmentCard: {
      marginTop: 8,
      borderRadius: 12,
      elevation: 1,
      backgroundColor: COLORS.surface,
    },
    assignmentRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    assignTitle: {
      fontWeight: '600',
      fontSize: 16,
      color: COLORS.strong,
      marginBottom: 4,
    },
    status: {
      fontWeight: '600',
      fontSize: 14,
      marginBottom: 4,
    },
    center: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },
  });
  
  const { courseId } = route.params || {};
  const [course, setCourse] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [totalAssignments, setTotalAssignments] = useState(0);
  const [completedAssignments, setCompletedAssignments] = useState(0);
  const [studyHours, setStudyHours] = useState(0);
  const [loading, setLoading] = useState(true);
  const userRole = useContext(UserRoleContext);
  const isAdmin = userRole === 'admin';
  const currentUser = useCurrentUser();

  useEffect(() => {
    if (courseId) {
      loadCourse();
    }
  }, [courseId]);

  async function loadCourse() {
    setLoading(true);
    try {
      const c = await fetchCourseById(courseId);
      setCourse(c);
      if (c?.title) {
        navigation.setOptions({ title: c.title });
      }

      // Load assignments and compute stats
      try {
        const userId = currentUser?.uid;
        const items = await fetchAssignmentsByCourse(courseId, userId);
        setAssignments(items || []);

        const total = items?.length || 0;
        const completed = items?.filter((a) => a.completed === 1).length || 0;
        
        // Calculate study hours from assignments
        const assignmentMinutes = items?.reduce((acc, a) => acc + (Number(a.study_time_minutes) || 0), 0) || 0;
        
        // Also get study hours from study_sessions table for this course
        const { getAll } = require('../db/sqlite');
        const sessionRows = await getAll(
          `SELECT IFNULL(SUM(duration_minutes), 0) AS total_minutes 
           FROM study_sessions 
           WHERE course_id = ?;`,
          [courseId]
        );
        const sessionMinutes = sessionRows?.[0]?.total_minutes || 0;
        
        // Combine both sources
        const totalMinutes = assignmentMinutes + sessionMinutes;
        const hours = Math.round((totalMinutes / 60) * 10) / 10;

        setTotalAssignments(total);
        setCompletedAssignments(completed);
        setStudyHours(hours);
      } catch (err) {
        console.warn('loadCourse assignments error', err);
      }
    } catch (err) {
      console.warn('loadCourse error', err);
      Alert.alert('Error', 'Unable to load course');
    } finally {
      setLoading(false);
    }
  }

  if (!courseId) {
    return (
      <View style={[styles.center, { backgroundColor: COLORS.background }]}>
        <Text>No course selected.</Text>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: COLORS.background }]}>
        <Text>Loading...</Text>
      </View>
    );
  }

  const completionRate = totalAssignments > 0
    ? Math.round((completedAssignments / totalAssignments) * 100)
    : 0;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: COLORS.background }]}
      contentContainerStyle={styles.scrollContent}
    >
      <Card style={styles.card} accessibilityLabel="Course details card">
        <Card.Content>
          <Title style={styles.title}>{course?.title ?? 'Course'}</Title>
          {course?.code ? <Text style={styles.meta}>Code: {course.code}</Text> : null}
          <Text style={styles.meta}>Expected hours: {course?.expected_hours ?? 0} per week</Text>

          <View style={styles.statsContainer}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{formatCount(totalAssignments)}</Text>
              <Text style={styles.statLabel}>Total Assignments</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{formatCount(completedAssignments)}</Text>
              <Text style={styles.statLabel}>Completed</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{studyHours}h</Text>
              <Text style={styles.statLabel}>Study Hours</Text>
            </View>
          </View>

          {isAdmin ? (
            <View style={styles.buttons}>
              <Button
                mode="contained"
                onPress={() =>
                  navigation.navigate('AssignmentForm', {
                    courseId,
                    courseTitle: course?.title,
                  })
                }
                accessibilityLabel="Add assignment to this course"
                style={[styles.button, { backgroundColor: COLORS.primary }]}
              >
                Add Assignment
              </Button>

              <Button
                mode="outlined"
                onPress={() => navigation.navigate('CourseForm', { id: courseId })}
                accessibilityLabel="Edit course"
                style={styles.button}
              >
                Edit Course
              </Button>
            </View>
          ) : (
            <Text style={[styles.meta, { marginTop: 8, textAlign: 'center' }]}>
              Contact an admin for changes
            </Text>
          )}
        </Card.Content>
      </Card>

      <View style={{ height: 12 }} />

      <Card style={styles.card} accessibilityLabel="Assignments list">
        <Card.Content>
          <Title style={styles.sectionTitle}>Assignments</Title>
          <Divider style={{ marginBottom: 12 }} />
          {assignments && assignments.length > 0 ? (
            assignments.map((a) => (
              <Card
                key={a.id}
                style={styles.assignmentCard}
                onPress={() =>
                  navigation.navigate('AssignmentDetail', {
                    assignmentId: a.id,
                    courseId,
                    courseTitle: course?.title,
                  })
                }
                accessibilityLabel={`Assignment ${a.title}`}
              >
                <Card.Content>
                  <View style={styles.assignmentRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.assignTitle}>{a.title}</Text>
                      {a.description ? <Text style={styles.meta}>{a.description}</Text> : null}
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={[styles.status, { color: a.completed ? COLORS.primary : COLORS.muted }]}>
                        {a.completed ? 'Done' : 'Pending'}
                      </Text>
                      <Text style={styles.meta}>
                        {a.study_time_minutes 
                          ? a.study_time_minutes >= 60 
                            ? `${Math.round((a.study_time_minutes / 60) * 10) / 10}h`
                            : `${Math.round(a.study_time_minutes)}m`
                          : '0m'}
                      </Text>
                    </View>
                  </View>
                </Card.Content>
              </Card>
            ))
          ) : (
            <Text style={[styles.meta, { marginTop: 8, textAlign: 'center' }]}>
              No assignments for this course yet.
            </Text>
          )}
        </Card.Content>
      </Card>
    </ScrollView>
  );
}




