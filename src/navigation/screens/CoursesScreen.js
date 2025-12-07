import { useIsFocused } from '@react-navigation/native';
import React, { useContext, useEffect, useState } from 'react';
import { Alert, FlatList, StyleSheet, View } from 'react-native';
import { Card, FAB, IconButton, Text, Title } from 'react-native-paper';
import { useColors } from '../../hooks/useColors';
import { formatCount } from '../../utils/formatters';
import { deleteCourse, fetchCoursesWithStats } from '../db/queries';
import { UserRoleContext } from '../UserRoleContext';

export default function CoursesScreen({ navigation }) {
  const COLORS = useColors();

  const styles = StyleSheet.create({
    container: { flex: 1 },
    listContent: { padding: 16, paddingBottom: 80 },
    courseCard: {
      marginBottom: 12,
      borderRadius: 16,
      backgroundColor: COLORS.surface,
      elevation: 2,
    },
    cardHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      marginBottom: 12,
    },
    cardTitleRow: {
      flex: 1,
    },
    courseTitle: {
      fontSize: 18,
      fontWeight: '700',
      color: COLORS.strong,
      marginBottom: 4,
    },
    courseCode: {
      fontSize: 14,
      color: COLORS.muted,
    },
    cardActions: {
      flexDirection: 'row',
    },
    cardStats: {
      flexDirection: 'row',
      gap: 24,
      marginTop: 8,
    },
    statItem: {
      alignItems: 'flex-start',
    },
    statValue: {
      fontSize: 20,
      fontWeight: '700',
      color: COLORS.primary,
    },
    statLabel: {
      fontSize: 12,
      color: COLORS.muted,
      marginTop: 2,
    },
    fab: {
      position: 'absolute',
      right: 16,
      bottom: 16,
      backgroundColor: COLORS.primary,
    },
    empty: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 24,
    },
    emptyText: {
      fontSize: 16,
      color: COLORS.muted,
      textAlign: 'center',
    },
  });
  
  const [courses, setCourses] = useState([]);
  const isFocused = useIsFocused();
  const userRole = useContext(UserRoleContext);
  const isAdmin = userRole === 'admin';

  useEffect(() => {
    if (isFocused) load();
  }, [isFocused]);

  async function load() {
    try {
      const data = await fetchCoursesWithStats();
      setCourses(data || []);
    } catch (err) {
      console.warn('fetchCourses error', err);
    }
  }

  function confirmDelete(id, title) {
    Alert.alert(
      'Delete course',
      `Are you sure you want to delete "${title}" and all its assignments?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => handleDelete(id) },
      ]
    );
  }

  async function handleDelete(id) {
    try {
      await deleteCourse(id);
      load();
    } catch (err) {
      console.warn('deleteCourse error', err);
      Alert.alert('Error', 'Failed to delete course. Please try again.');
    }
  }

  function getCompletionRate(course) {
    const total = course.total_assignments || 0;
    if (total === 0) return 0;
    const completed = course.completed_assignments || 0;
    return Math.round((completed / total) * 100);
  }

  function renderItem({ item }) {
    const completion = getCompletionRate(item);
    const assignmentCount = item.total_assignments || 0;

    return (
      <Card
        style={styles.courseCard}
        onPress={() => navigation.navigate('CourseDetail', { courseId: item.id })}
        accessibilityLabel={`${item.title}, ${formatCount(assignmentCount)} assignments, ${completion}% complete`}
      >
        <Card.Content>
          <View style={styles.cardHeader}>
            <View style={styles.cardTitleRow}>
              <Title style={styles.courseTitle}>{item.title}</Title>
              {item.code ? <Text style={styles.courseCode}>{item.code}</Text> : null}
            </View>
            {isAdmin ? (
              <View style={styles.cardActions}>
                <IconButton
                  icon="pencil"
                  size={20}
                  onPress={(e) => {
                    e.stopPropagation();
                    navigation.navigate('CourseForm', { id: item.id });
                  }}
                  accessibilityLabel={`Edit ${item.title}`}
                />
                <IconButton
                  icon="delete"
                  size={20}
                  onPress={(e) => {
                    e.stopPropagation();
                    confirmDelete(item.id, item.title);
                  }}
                  accessibilityLabel={`Delete ${item.title}`}
                />
              </View>
            ) : null}
          </View>

          <View style={styles.cardStats}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{formatCount(assignmentCount)}</Text>
              <Text style={styles.statLabel}>Assignments</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{completion}%</Text>
              <Text style={styles.statLabel}>Complete</Text>
            </View>
          </View>
        </Card.Content>
      </Card>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: COLORS.background }]}>
      {courses.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>No courses yet. Tap + to add one.</Text>
        </View>
      ) : (
        <FlatList
          data={courses}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          style={{ backgroundColor: COLORS.background }}
        />
      )}

      {isAdmin ? (
        <FAB
          icon="plus"
          label="Add Course"
          style={styles.fab}
          onPress={() => navigation.navigate('CourseForm')}
          accessibilityLabel="Add a new course"
        />
      ) : null}
    </View>
  );
}




