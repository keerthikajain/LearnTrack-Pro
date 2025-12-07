import { useFocusEffect } from '@react-navigation/native';
import { format } from 'date-fns';
import React, { useCallback, useContext, useState } from 'react';
import { Alert, FlatList, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { ActivityIndicator, Chip, FAB, IconButton, List, Text } from 'react-native-paper';
import { useCurrentUser } from '../../context/UserContext';
import { useColors } from '../../hooks/useColors';
import {
    deleteAssignment,
    fetchAllAssignments,
    fetchAssignmentsByCourse,
    updateAssignment,
} from '../db/queries';
import { UserRoleContext } from '../UserRoleContext';

export default function AssignmentsScreen({ route, navigation }) {
  const COLORS = useColors();

    const styles = StyleSheet.create({
    container: { flex: 1 },
    filterScrollContainer: {
      backgroundColor: COLORS.surface,
      borderBottomWidth: 1,
      borderBottomColor: COLORS.divider,
    },
    filterContainer: {
      flexDirection: 'row',
      paddingHorizontal: 12,
      paddingVertical: 12,
      gap: 8,
    },
    filterChip: {
      marginRight: 4,
    },
    centered: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 24,
    },
    fab: {
      position: 'absolute',
      right: 16,
      bottom: 16,
      backgroundColor: COLORS.primary,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    chip: {
      marginLeft: 8,
    },
    flexGrow: {
      flexGrow: 1,
      justifyContent: 'center',
    },
    emptyText: {
      fontSize: 16,
      color: COLORS.muted,
      textAlign: 'center',
    },
  });
  
  const { courseId, courseTitle } = route.params || {};
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('all'); // 'all', 'pending', 'completed', 'overdue'
  const userRole = useContext(UserRoleContext);
  const isAdmin = userRole === 'admin';
  const currentUser = useCurrentUser();

  const loadAssignments = useCallback(async () => {
    try {
      setLoading(true);
      const userId = currentUser?.uid;
      const data = courseId
        ? await fetchAssignmentsByCourse(courseId, userId)
        : await fetchAllAssignments(userId);
      setAssignments(data || []);
    } catch (error) {
      console.warn('fetchAssignments error', error);
    } finally {
      setLoading(false);
    }
  }, [courseId, currentUser]);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    loadAssignments().finally(() => setRefreshing(false));
  }, [loadAssignments]);

  useFocusEffect(
    useCallback(() => {
      handleRefresh();
    }, [handleRefresh])
  );

  React.useEffect(() => {
    if (courseTitle) {
      navigation.setOptions({ title: `${courseTitle} Assignments` });
    } else {
      navigation.setOptions({ title: 'All Assignments' });
    }
  }, [courseTitle, navigation]);

  const handleDelete = (assignmentId, assignmentTitle) => {
    if (!isAdmin) return;
    Alert.alert(
      'Delete assignment',
      `Are you sure you want to delete "${assignmentTitle}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteAssignment(assignmentId);
              await loadAssignments();
            } catch (error) {
              console.warn('deleteAssignment error', error);
              Alert.alert('Error', 'Failed to delete assignment. Please try again.');
            }
          },
        },
      ]
    );
  };

  const handleToggleCompleted = async (assignment) => {
    try {
      const userId = currentUser?.uid;
      const newCompleted = assignment.completed ? 0 : 1;
      
      // If marking as done and no study time logged, use estimated time
      const updates = { completed: newCompleted };
      if (newCompleted === 1 && (!assignment.study_time_minutes || assignment.study_time_minutes === 0)) {
        if (assignment.estimated_minutes && assignment.estimated_minutes > 0) {
          updates.study_time_minutes = assignment.estimated_minutes;
        }
      }
      
      await updateAssignment(assignment.id, updates, userId);
      await loadAssignments();
    } catch (error) {
      console.warn('toggle complete error', error);
      Alert.alert('Error', 'Failed to update assignment. Please try again.');
    }
  };

  // Admin sees only 'all' and 'overdue', students see all filters
  const availableFilters = isAdmin ? ['all', 'overdue'] : ['all', 'pending', 'completed', 'overdue'];
  
  const filteredAssignments = assignments
    .filter((item) => {
      const now = Date.now();
      const isOverdue = item.due_date && item.due_date < now && !item.completed;
      
      if (filter === 'pending') return !item.completed && !isOverdue;
      if (filter === 'completed') return item.completed === 1;
      if (filter === 'overdue') return isOverdue;
      return true;
    })
    .sort((a, b) => {
      // Sort by due date (nearest first), then by title
      if (a.due_date && b.due_date) {
        return a.due_date - b.due_date;
      }
      if (a.due_date) return -1;
      if (b.due_date) return 1;
      return (a.title || '').localeCompare(b.title || '');
    });

  const renderAssignment = ({ item }) => {
    const now = Date.now();
    const isOverdue = item.due_date && item.due_date < now && !item.completed;
    const dueLabel = item.due_date ? format(new Date(item.due_date), 'MMM d, yyyy') : 'No due date';
    const statusLabel = isOverdue ? 'Overdue' : item.completed ? 'Completed' : 'Pending';
    const studyHours = item.study_time_minutes
      ? Math.round((item.study_time_minutes / 60) * 10) / 10
      : 0;
    const studyLabel = studyHours > 0 ? `${studyHours}h logged` : 'No study logged';
    const courseInfo = item.course_title ? `${item.course_title} • ` : '';

    // Admin users don't see red overdue styling
    const showOverdueStyle = isOverdue && !isAdmin;

    return (
      <List.Item
        title={item.title}
        description={`${courseInfo}${dueLabel} • ${statusLabel}\n${studyLabel}`}
        descriptionNumberOfLines={2}
        left={(props) => (
          <List.Icon
            {...props}
            icon={item.completed ? 'check-circle' : showOverdueStyle ? 'alert-circle' : 'clipboard-text-outline'}
            color={item.completed ? COLORS.primary : showOverdueStyle ? COLORS.accentCoral : COLORS.muted}
          />
        )}
        onPress={() =>
          navigation.navigate('AssignmentDetail', {
            assignmentId: item.id,
            courseId: courseId || item.course_id,
            courseTitle: courseTitle || item.course_title,
          })
        }
        accessibilityLabel={`${item.title}, ${statusLabel}, ${dueLabel}`}
        right={() => (
          <View style={styles.row}>
            {!isAdmin && (
              <Chip
                icon={item.completed ? 'checkbox-marked' : 'checkbox-blank-outline'}
                onPress={() => handleToggleCompleted(item)}
                style={styles.chip}
                selected={item.completed === 1}
                accessibilityLabel={
                  item.completed
                    ? 'Mark assignment as pending'
                    : 'Mark assignment as done'
                }
              >
                {item.completed ? 'Done' : 'Pending'}
              </Chip>
            )}
            {isAdmin && (
              <IconButton
                icon="delete"
                size={20}
                iconColor={COLORS.accentCoral}
                onPress={(e) => {
                  e.stopPropagation();
                  handleDelete(item.id, item.title);
                }}
                accessibilityLabel={`Delete ${item.title}`}
              />
            )}
          </View>
        )}
      />
    );
  };

  if (loading && assignments.length === 0) {
    return (
      <View style={[styles.centered, { backgroundColor: COLORS.background }]}>
        <ActivityIndicator size="large" accessibilityLabel="Loading assignments" />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: COLORS.background }]}>
      <View style={styles.filterScrollContainer}>
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterContainer}
        >
          <Chip
            selected={filter === 'all'}
            onPress={() => setFilter('all')}
            style={styles.filterChip}
            accessibilityLabel="Show all assignments"
          >
            All
          </Chip>
          {!isAdmin && (
            <Chip
              selected={filter === 'pending'}
              onPress={() => setFilter('pending')}
              style={styles.filterChip}
              accessibilityLabel="Show pending assignments"
            >
              Pending
            </Chip>
          )}
          {!isAdmin && (
            <Chip
              selected={filter === 'completed'}
              onPress={() => setFilter('completed')}
              style={styles.filterChip}
              accessibilityLabel="Show completed assignments"
            >
              Completed
            </Chip>
          )}
          <Chip
            selected={filter === 'overdue'}
            onPress={() => setFilter('overdue')}
            style={styles.filterChip}
            selectedColor={COLORS.accentCoral}
            accessibilityLabel="Show overdue assignments"
          >
            Overdue
          </Chip>
        </ScrollView>
      </View>

      <FlatList
        data={filteredAssignments}
        keyExtractor={(item) => item.id}
        renderItem={renderAssignment}
        contentContainerStyle={filteredAssignments.length === 0 && styles.flexGrow}
        style={{ backgroundColor: COLORS.background }}
        ListEmptyComponent={
          <View style={[styles.centered, { backgroundColor: COLORS.background }]}>
            <Text style={styles.emptyText}>
              {filter === 'all'
                ? 'No assignments yet. Tap + to create one.'
                : filter === 'pending'
                ? 'No pending assignments.'
                : filter === 'overdue'
                ? 'No overdue assignments. Great job! 🎉'
                : 'No completed assignments.'}
            </Text>
          </View>
        }
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
      />

      {isAdmin ? (
        <FAB
          icon="plus"
          label="Add Assignment"
          style={styles.fab}
          onPress={() =>
            navigation.navigate('AssignmentForm', {
              courseId,
              courseTitle,
            })
          }
          accessibilityLabel="Add a new assignment"
        />
      ) : null}
    </View>
  );
}

