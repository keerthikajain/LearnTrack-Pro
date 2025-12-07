// File: src/navigation/screens/RemindersScreen.js
// Reminders screen with CRUD operations for reminders table

import DateTimePicker from '@react-native-community/datetimepicker';
import { useFocusEffect } from '@react-navigation/native';
import { format } from 'date-fns';
import React, { useCallback, useState } from 'react';
import { Alert, FlatList, ScrollView, StyleSheet, View } from 'react-native';
import {
    ActivityIndicator,
    Button,
    Card,
    Dialog,
    FAB,
    IconButton,
    List,
    Portal,
    Text,
    TextInput
} from 'react-native-paper';
import { useCurrentUser } from '../../context/UserContext';
import { useColors } from '../../hooks/useColors';
import {
    deleteReminder,
    fetchAllReminders,
    insertReminder,
    updateReminder,
} from '../db/queries';

const dateFormat = 'MMM d, yyyy h:mm a';

function formatDisplayDate(value) {
  if (!value) return 'No due date';
  try {
    return format(new Date(value), dateFormat);
  } catch (error) {
    return 'Invalid date';
  }
}

export default function RemindersScreen({ navigation }) {
  const COLORS = useColors();
  const currentUser = useCurrentUser();
  const userId = currentUser?.uid;

  const styles = StyleSheet.create({
    container: {
      flex: 1,
    },
    center: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },
    scrollContent: {
      padding: 16,
      paddingBottom: 80,
    },
    headerCard: {
      borderRadius: 20,
      elevation: 3,
      backgroundColor: COLORS.surface,
      marginBottom: 16,
    },
    title: {
      fontWeight: '700',
      color: COLORS.strong,
      marginBottom: 4,
    },
    subtitle: {
      color: COLORS.muted,
      marginBottom: 12,
    },
    exportButton: {
      borderRadius: 24,
      alignSelf: 'flex-start',
    },
    listCard: {
      borderRadius: 20,
      elevation: 3,
      backgroundColor: COLORS.surface,
    },
    sectionTitle: {
      fontWeight: '700',
      marginBottom: 4,
      color: COLORS.strong,
    },
    infoText: {
      fontSize: 12,
      color: COLORS.muted,
      marginBottom: 12,
    },
    empty: {
      color: COLORS.muted,
      textAlign: 'center',
      paddingVertical: 24,
    },
    itemActions: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    fab: {
      position: 'absolute',
      margin: 16,
      right: 0,
      bottom: 0,
      backgroundColor: COLORS.primary,
    },
    dateButton: {
      marginTop: 12,
    },
    errorText: {
      color: COLORS.accentCoral,
      fontSize: 12,
      marginTop: 4,
    },
  });
  
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogVisible, setDialogVisible] = useState(false);
  const [editingReminder, setEditingReminder] = useState(null);
  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [titleError, setTitleError] = useState('');

  const loadReminders = useCallback(async () => {
    setLoading(true);
    try {
      // Load custom reminders
      const reminderData = await fetchAllReminders();
      
      // Load assignments that are not completed and due within next 7 days
      const { getAll } = require('../db/sqlite');
      const now = Date.now();
      const sevenDaysFromNow = now + (7 * 24 * 60 * 60 * 1000); // 7 days in milliseconds
      
      // Load assignments with user-specific completion status
      let upcomingAssignments;
      if (userId) {
        upcomingAssignments = await getAll(
          `SELECT a.id, a.title, a.due_date, c.title as course_name,
                  COALESCE(uap.completed, a.completed) as completed
           FROM assignments a 
           LEFT JOIN courses c ON a.course_id = c.id 
           LEFT JOIN user_assignment_progress uap ON a.id = uap.assignment_id AND uap.user_id = ?
           WHERE a.due_date IS NOT NULL 
           AND a.due_date >= ?
           AND a.due_date <= ?
           AND COALESCE(uap.completed, a.completed) = 0
           ORDER BY a.due_date ASC`,
          [userId, now, sevenDaysFromNow]
        );
      } else {
        upcomingAssignments = await getAll(
          `SELECT a.id, a.title, a.due_date, c.title as course_name, a.completed
           FROM assignments a 
           LEFT JOIN courses c ON a.course_id = c.id 
           WHERE a.due_date IS NOT NULL 
           AND a.due_date >= ?
           AND a.due_date <= ?
           AND a.completed = 0
           ORDER BY a.due_date ASC`,
          [now, sevenDaysFromNow]
        );
      }
      
      // Combine reminders and upcoming assignments
      const combined = [
        ...(reminderData || []).map(r => ({ ...r, type: 'reminder' })),
        ...(upcomingAssignments || []).map(a => ({ ...a, type: 'assignment' }))
      ].sort((a, b) => (a.due_date || 0) - (b.due_date || 0));
      
      // Show all items (no limit)
      setReminders(combined);
    } catch (err) {
      console.warn('loadReminders error', err);
      setReminders([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadReminders();
    }, [loadReminders])
  );

  const handleAddReminder = () => {
    setEditingReminder(null);
    setTitle('');
    const now = new Date();
    // Set to 1 hour from now as default
    now.setHours(now.getHours() + 1);
    setDueDate(now);
    setTitleError('');
    setShowDatePicker(false);
    setShowTimePicker(false);
    setDialogVisible(true);
  };

  const handleEditReminder = (reminder) => {
    setEditingReminder(reminder);
    setTitle(reminder.title || '');
    const reminderDate = reminder.due_date ? new Date(reminder.due_date) : new Date();
    // Validate the date
    if (isNaN(reminderDate.getTime())) {
      setDueDate(new Date());
    } else {
      setDueDate(reminderDate);
    }
    setTitleError('');
    setShowDatePicker(false);
    setShowTimePicker(false);
    setDialogVisible(true);
  };

  const handleCompleteReminder = (reminder) => {
    Alert.alert('Complete Reminder', `Mark "${reminder.title}" as complete?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Complete',
        onPress: async () => {
          try {
            await deleteReminder(reminder.id);
            await loadReminders();
            Alert.alert('Success', 'Reminder marked as complete and removed!');
          } catch (err) {
            console.warn('completeReminder error', err);
            Alert.alert('Error', 'Failed to complete reminder');
          }
        },
      },
    ]);
  };

  const handleDeleteReminder = (reminder) => {
    Alert.alert('Delete Reminder', `Are you sure you want to delete "${reminder.title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteReminder(reminder.id);
            await loadReminders();
          } catch (err) {
            console.warn('deleteReminder error', err);
            Alert.alert('Error', 'Failed to delete reminder');
          }
        },
      },
    ]);
  };

  const validateAndSave = async () => {
    // Validation
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setTitleError('Title is required');
      return;
    }
    if (trimmedTitle.length < 3) {
      setTitleError('Title must be at least 3 characters');
      return;
    }

    // Validate due date
    if (!dueDate || isNaN(dueDate.getTime())) {
      Alert.alert('Invalid Date', 'Please select a valid due date');
      return;
    }

    setTitleError('');

    try {
      if (editingReminder) {
        await updateReminder(editingReminder.id, {
          title: trimmedTitle,
          due_date: dueDate.getTime(),
        });
      } else {
        await insertReminder({
          title: trimmedTitle,
          due_date: dueDate.getTime(),
        });
      }
      setDialogVisible(false);
      await loadReminders();
    } catch (err) {
      console.warn('saveReminder error', err);
      Alert.alert('Error', 'Failed to save reminder');
    }
  };

  const handleExportCalendar = () => {
    // Stretch goal: Generate .ics file for upcoming reminders/assignments
    // This is a placeholder - real implementation would require:
    // 1. Generate .ics text content
    // 2. Use expo-sharing or expo-file-system to save/share
    Alert.alert(
      'Export to Calendar',
      'This feature will export upcoming reminders and assignments to a .ics file that can be imported into your calendar app. (Stretch goal - not yet implemented)'
    );
  };

  const renderItem = ({ item }) => {
    const dueLabel = formatDisplayDate(item.due_date);
    const isAssignment = item.type === 'assignment';
    const icon = isAssignment ? 'clipboard-text' : 'bell-ring';
    
    // Calculate days left
    const now = Date.now();
    const dueTime = item.due_date || now;
    const daysLeft = Math.ceil((dueTime - now) / (1000 * 60 * 60 * 24));
    const daysText = daysLeft === 0 ? 'Due today!' : 
                     daysLeft === 1 ? 'Due tomorrow' : 
                     daysLeft < 0 ? 'Overdue!' :
                     `${daysLeft} days left`;
    
    const subtitle = isAssignment 
      ? `${daysText} • ${dueLabel}${item.course_name ? ` • ${item.course_name}` : ''}`
      : dueLabel;

    return (
      <List.Item
        title={item.title}
        description={subtitle}
        left={(props) => <List.Icon {...props} icon={icon} color={COLORS.primary} />}
        right={(props) => (
          <View style={styles.itemActions}>
            {!isAssignment && (
              <>
                <IconButton
                  {...props}
                  icon="check-circle"
                  size={20}
                  iconColor={COLORS.accentGreen}
                  onPress={() => handleCompleteReminder(item)}
                  accessibilityLabel={`Mark reminder ${item.title} as complete`}
                />
                <IconButton
                  {...props}
                  icon="pencil"
                  size={20}
                  onPress={() => handleEditReminder(item)}
                  accessibilityLabel={`Edit reminder ${item.title}`}
                />
                <IconButton
                  {...props}
                  icon="delete"
                  size={20}
                  iconColor={COLORS.accentCoral}
                  onPress={() => handleDeleteReminder(item)}
                  accessibilityLabel={`Delete reminder ${item.title}`}
                />
              </>
            )}
            {isAssignment && (
              <IconButton
                {...props}
                icon="arrow-right"
                size={20}
                onPress={() => navigation.navigate('AssignmentDetail', { assignmentId: item.id })}
                accessibilityLabel={`View assignment ${item.title}`}
              />
            )}
          </View>
        )}
        accessibilityLabel={`${isAssignment ? 'Assignment' : 'Reminder'} ${item.title}, due ${dueLabel}`}
      />
    );
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: COLORS.background }]}>
        <ActivityIndicator size="large" accessibilityLabel="Loading reminders" />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: COLORS.background }]} accessibilityLabel="Reminders screen">
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Card style={styles.listCard} accessibilityLabel="Reminders and deadlines list">
          <Card.Content>
            <Text style={styles.sectionTitle}>Upcoming Reminders</Text>
            <Text style={styles.infoText}>
              Showing assignments due in next 7 days and custom reminders
            </Text>
            {reminders.length === 0 ? (
              <Text style={styles.empty} accessibilityLabel="No urgent items">
                No upcoming deadlines or reminders. You're all caught up! 🎉
              </Text>
            ) : (
              <FlatList
                data={reminders}
                keyExtractor={(item) => `${item.type}-${item.id}`}
                renderItem={renderItem}
                scrollEnabled={false}
                accessibilityLabel="Urgent reminders and deadlines list"
              />
            )}
          </Card.Content>
        </Card>
      </ScrollView>

      <FAB
        icon="plus"
        style={styles.fab}
        onPress={handleAddReminder}
        accessibilityLabel="Add new reminder"
      />

      {/* Add/Edit Reminder Dialog */}
      <Portal>
        <Dialog
          visible={dialogVisible}
          onDismiss={() => setDialogVisible(false)}
          accessibilityLabel={editingReminder ? 'Edit reminder dialog' : 'Add reminder dialog'}
        >
          <Dialog.Title>{editingReminder ? 'Edit Reminder' : 'Add Reminder'}</Dialog.Title>
          <Dialog.Content>
            <TextInput
              label="Title"
              value={title}
              onChangeText={(text) => {
                setTitle(text);
                setTitleError('');
              }}
              error={!!titleError}
              accessibilityLabel="Reminder title input"
            />
            {titleError ? <Text style={styles.errorText}>{titleError}</Text> : null}

            <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
              <Button
                mode="outlined"
                onPress={() => setShowDatePicker(true)}
                style={{ flex: 1 }}
                accessibilityLabel="Select date"
              >
                {format(dueDate, 'MMM d, yyyy')}
              </Button>
              <Button
                mode="outlined"
                onPress={() => setShowTimePicker(true)}
                style={{ flex: 1 }}
                accessibilityLabel="Select time"
              >
                {format(dueDate, 'h:mm a')}
              </Button>
            </View>

            {showDatePicker && (
              <DateTimePicker
                value={dueDate}
                mode="date"
                display="default"
                onChange={(event, selectedDate) => {
                  setShowDatePicker(false);
                  if (selectedDate) {
                    // Keep the time, update only the date
                    const newDate = new Date(selectedDate);
                    newDate.setHours(dueDate.getHours());
                    newDate.setMinutes(dueDate.getMinutes());
                    setDueDate(newDate);
                  }
                }}
              />
            )}

            {showTimePicker && (
              <DateTimePicker
                value={dueDate}
                mode="time"
                is24Hour={false}
                display="default"
                onChange={(event, selectedTime) => {
                  setShowTimePicker(false);
                  if (selectedTime) {
                    // Keep the date, update only the time
                    const newDate = new Date(dueDate);
                    newDate.setHours(selectedTime.getHours());
                    newDate.setMinutes(selectedTime.getMinutes());
                    setDueDate(newDate);
                  }
                }}
              />
            )}
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setDialogVisible(false)} accessibilityLabel="Cancel">
              Cancel
            </Button>
            <Button
              onPress={validateAndSave}
              mode="contained"
              accessibilityLabel={editingReminder ? 'Save changes' : 'Add reminder'}
            >
              {editingReminder ? 'Save' : 'Add'}
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </View>
  );
}

