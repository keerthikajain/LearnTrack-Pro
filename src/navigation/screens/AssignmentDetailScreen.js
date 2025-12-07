import { format } from 'date-fns';
import React, { useCallback, useContext, useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import {
    ActivityIndicator,
    Button,
    Card,
    Chip,
    Dialog,
    HelperText,
    Portal,
    Text,
    TextInput,
} from 'react-native-paper';
import { useCurrentUser } from '../../context/UserContext';
import { useColors } from '../../hooks/useColors';
import {
    deleteAssignment,
    fetchAssignmentById,
    logStudyTime,
    updateAssignment,
} from '../db/queries';
import { UserRoleContext } from '../UserRoleContext';

export default function AssignmentDetailScreen({ route, navigation }) {
  const COLORS = useColors();

  const styles = StyleSheet.create({
    container: {
      padding: 16,
      paddingBottom: 40,
    },
    centered: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },
    detailCard: {
      borderRadius: 20,
      elevation: 3,
      marginBottom: 16,
      backgroundColor: COLORS.surface,
    },
    title: {
      marginTop: 8,
      marginBottom: 8,
      fontWeight: '700',
    },
    subtitle: {
      marginTop: 8,
      marginBottom: 16,
    },
    row: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      marginTop: 12,
      marginBottom: 16,
    },
    chip: {
      marginRight: 8,
      marginBottom: 8,
    },
    statsContainer: {
      marginTop: 8,
      gap: 8,
    },
    statText: {
      marginBottom: 4,
    },
    actions: {
      marginTop: 8,
      gap: 12,
    },
    buttonSpacing: {
      marginBottom: 12,
    },
    buttonContent: {
      height: 50,
    },
    sectionLabel: {
      marginBottom: 8,
    },
    readOnlyNote: {
      marginTop: 16,
      textAlign: 'center',
      lineHeight: 20,
    },
  });
  
  const { assignmentId, courseId, courseTitle } = route.params || {};
  const [assignment, setAssignment] = useState(null);
  const [loading, setLoading] = useState(false);
  const [logDialogVisible, setLogDialogVisible] = useState(false);
  const [logMinutes, setLogMinutes] = useState('');
  const [logError, setLogError] = useState('');
  const userRole = useContext(UserRoleContext);
  const isAdmin = userRole === 'admin';
  const currentUser = useCurrentUser();

  const loadAssignment = useCallback(async () => {
    if (!assignmentId) return;
    try {
      setLoading(true);
      const userId = currentUser?.uid;
      const data = await fetchAssignmentById(assignmentId, userId);
      if (data) {
        setAssignment(data);
        navigation.setOptions({ title: data.title || 'Assignment' });
      }
    } catch (error) {
      console.warn('fetchAssignmentById error', error);
    } finally {
      setLoading(false);
    }
  }, [assignmentId, navigation, currentUser]);

  useEffect(() => {
    loadAssignment();
  }, [loadAssignment]);

  const dueLabel = assignment?.due_date
    ? format(new Date(assignment.due_date), 'MMM d, yyyy')
    : 'No due date';

  const studyHours = assignment?.study_time_minutes
    ? Math.round((assignment.study_time_minutes / 60) * 10) / 10
    : 0;

  const handleToggleComplete = async () => {
    if (!assignment || !isAdmin) return;
    const updated = assignment.completed ? 0 : 1;
    try {
      const userId = currentUser?.uid;
      await updateAssignment(assignment.id, { completed: updated }, userId);
      await loadAssignment();
    } catch (error) {
      console.warn('updateAssignment error', error);
      Alert.alert('Error', 'Failed to update assignment. Please try again.');
    }
  };

  const openLogDialog = () => {
    if (!isAdmin) return;
    setLogMinutes('');
    setLogError('');
    setLogDialogVisible(true);
  };

  const handleLogSubmit = async () => {
    if (!assignment || !isAdmin) return;
    const numericValue = Number(logMinutes);
    if (Number.isNaN(numericValue) || numericValue <= 0) {
      setLogError('Enter minutes greater than zero.');
      return;
    }
    try {
      await logStudyTime(assignment.id, numericValue);
      setLogDialogVisible(false);
      await loadAssignment();
    } catch (error) {
      console.warn('logStudyTime error', error);
      Alert.alert('Error', 'Failed to log study time. Please try again.');
    }
  };

  const handleDelete = () => {
    if (!assignment || !isAdmin) return;
    Alert.alert(
      'Delete Assignment',
      `Are you sure you want to delete "${assignment.title}"? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteAssignment(assignment.id);
              navigation.goBack();
            } catch (error) {
              console.warn('deleteAssignment error', error);
              Alert.alert('Error', 'Failed to delete assignment. Please try again.');
            }
          },
        },
      ]
    );
  };

  if (loading && !assignment) {
    return (
      <View style={[styles.centered, { backgroundColor: COLORS.background }]}>
        <ActivityIndicator size="large" accessibilityLabel="Loading assignment" />
      </View>
    );
  }

  if (!assignment) {
    return (
      <View style={[styles.centered, { backgroundColor: COLORS.background }]}>
        <Text variant="bodyLarge" style={{ color: COLORS.muted }}>
          No assignment found.
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={{ backgroundColor: COLORS.background }}
      contentContainerStyle={styles.container}
    >
      <Card mode="elevated" style={styles.detailCard}>
        <Card.Content>
          {courseTitle ? (
            <Text variant="labelMedium" style={[styles.sectionLabel, { color: COLORS.muted }]}>
              Course: {courseTitle}
            </Text>
          ) : null}
          <Text variant="titleLarge" style={[styles.title, { color: COLORS.strong }]}>
            {assignment.title}
          </Text>
          <Text variant="bodyMedium" style={[styles.subtitle, { color: COLORS.muted }]}>
            {assignment.description || 'No description provided.'}
          </Text>

          <View style={styles.row}>
            <Chip
              icon={assignment.completed ? 'check' : 'clock'}
              style={[
                styles.chip,
                { backgroundColor: assignment.completed ? COLORS.accent : COLORS.card },
              ]}
              selected={assignment.completed === 1}
              selectedColor={COLORS.primary}
            >
              {assignment.completed ? 'Completed' : 'In progress'}
            </Chip>
            <Chip icon="calendar" style={[styles.chip, { backgroundColor: COLORS.card }]}>
              {dueLabel}
            </Chip>
          </View>

          <View style={styles.statsContainer}>
            <Text variant="bodyMedium" style={[styles.statText, { color: COLORS.strong }]}>
              Estimated time: {assignment.estimated_minutes || 0} min
            </Text>
            <Text variant="bodyMedium" style={[styles.statText, { color: COLORS.strong }]}>
              Logged study time: {studyHours > 0 ? `${studyHours}h` : `${assignment.study_time_minutes || 0} min`}
            </Text>
          </View>
        </Card.Content>
      </Card>

      {isAdmin ? (
        <View style={styles.actions}>
          <Button
            mode="contained"
            onPress={handleToggleComplete}
            style={[styles.buttonSpacing, { borderRadius: 999, backgroundColor: COLORS.primary }]}
            contentStyle={styles.buttonContent}
            labelStyle={{ fontWeight: '600' }}
            accessibilityLabel={
              assignment.completed ? 'Mark assignment as incomplete' : 'Mark assignment as complete'
            }
          >
            {assignment.completed ? 'Mark Incomplete' : 'Mark Complete'}
          </Button>
          <Button
            mode="outlined"
            onPress={openLogDialog}
            style={[styles.buttonSpacing, { borderRadius: 999 }]}
            contentStyle={styles.buttonContent}
            accessibilityLabel="Log study time"
          >
            Log Study Time
          </Button>
          <Button
            mode="text"
            onPress={() =>
              navigation.navigate('AssignmentForm', {
                courseId: courseId || assignment.course_id,
                assignmentId: assignment.id,
                courseTitle,
              })
            }
            style={styles.buttonSpacing}
            labelStyle={{ color: COLORS.primary, fontWeight: '600' }}
            accessibilityLabel="Edit assignment"
          >
            Edit
          </Button>
          <Button
            mode="text"
            onPress={handleDelete}
            style={styles.buttonSpacing}
            labelStyle={{ color: COLORS.accentCoral, fontWeight: '600' }}
            accessibilityLabel="Delete assignment"
          >
            Delete
          </Button>
        </View>
      ) : (
        <Text style={[styles.readOnlyNote, { color: COLORS.muted }]}>
          Students can review progress here. Admin access is required to update or delete assignments.
        </Text>
      )}

      <Portal>
        <Dialog visible={logDialogVisible} onDismiss={() => setLogDialogVisible(false)}>
          <Dialog.Title>Log study time</Dialog.Title>
          <Dialog.Content>
            <TextInput
              label="Minutes"
              value={logMinutes}
              onChangeText={(value) => {
                setLogMinutes(value);
                setLogError('');
              }}
              keyboardType="numeric"
              inputMode="numeric"
              accessibilityLabel="Minutes studied"
            />
            <HelperText type="error" visible={Boolean(logError)}>
              {logError}
            </HelperText>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setLogDialogVisible(false)}>Cancel</Button>
            <Button onPress={handleLogSubmit}>Save</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </ScrollView>
  );
}




