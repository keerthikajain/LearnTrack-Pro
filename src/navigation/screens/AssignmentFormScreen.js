import DateTimePicker from '@react-native-community/datetimepicker';
import { format, parseISO } from 'date-fns';
import React, { useContext, useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { Button, HelperText, Menu, Text, TextInput } from 'react-native-paper';
import { useColors } from '../../hooks/useColors';
import {
    fetchAssignmentById,
    fetchCoursesWithStats,
    insertAssignment,
    updateAssignment,
} from '../db/queries';
import { UserRoleContext } from '../UserRoleContext';

const dateFormat = 'MMM d, yyyy';

function formatDisplayDate(value) {
  if (!value) return '';
  try {
    return format(new Date(value), dateFormat);
  } catch (error) {
    return '';
  }
}

export default function AssignmentFormScreen({ navigation, route }) {
  const COLORS = useColors();

  const styles = StyleSheet.create({
    container: {
      flex: 1,
    },
    readOnlyContainer: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 24,
    },
    scrollContent: {
      padding: 20,
    },
    readOnlyText: {
      textAlign: 'center',
      color: COLORS.muted,
      lineHeight: 20,
      marginBottom: 12,
    },
    input: {
      marginBottom: 12,
    },
    sectionLabel: {
      marginBottom: 12,
    },
    clearButton: {
      alignSelf: 'flex-start',
      marginBottom: 8,
    },
    submit: {
      marginTop: 16,
    },
    buttonContent: {
      height: 50,
    },
  });
  
  const { courseId: initialCourseId, assignmentId, courseTitle: initialCourseTitle } = route.params || {};
  const isEditMode = !!assignmentId;
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedCourseId, setSelectedCourseId] = useState(initialCourseId || null);
  const [selectedCourseTitle, setSelectedCourseTitle] = useState(initialCourseTitle || '');
  const [courses, setCourses] = useState([]);
  const [courseMenuVisible, setCourseMenuVisible] = useState(false);
  const [dueDate, setDueDate] = useState(null);
  const [estimatedMinutes, setEstimatedMinutes] = useState('');
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [webDateText, setWebDateText] = useState('');
  const userRole = useContext(UserRoleContext);
  const isAdmin = userRole === 'admin';

  useEffect(() => {
    if (assignmentId) {
      navigation.setOptions({ title: 'Edit Assignment' });
      loadAssignment();
    } else {
      navigation.setOptions({ title: 'New Assignment' });
    }
    loadCourses();
  }, [assignmentId, navigation]);

  const loadCourses = async () => {
    try {
      const coursesData = await fetchCoursesWithStats();
      setCourses(coursesData || []);
      // If courseId was provided, find and set the course title
      if (initialCourseId && coursesData) {
        const course = coursesData.find(c => c.id === initialCourseId);
        if (course) {
          setSelectedCourseTitle(course.title);
        }
      }
    } catch (error) {
      console.warn('loadCourses error', error);
    }
  };

  const loadAssignment = async () => {
    try {
      setLoading(true);
      const existing = await fetchAssignmentById(assignmentId);
      if (existing) {
        setTitle(existing.title || '');
        setDescription(existing.description || '');
        setSelectedCourseId(existing.course_id || null);
        setDueDate(existing.due_date || null);
        setEstimatedMinutes(existing.estimated_minutes ? String(existing.estimated_minutes) : '');
        if (Platform.OS === 'web' && existing.due_date) {
          setWebDateText(format(new Date(existing.due_date), 'yyyy-MM-dd'));
        }
        // Find course title from existing data or courses list
        if (existing.course_title) {
          setSelectedCourseTitle(existing.course_title);
        } else if (existing.course_id && courses.length > 0) {
          const course = courses.find(c => c.id === existing.course_id);
          if (course) {
            setSelectedCourseTitle(course.title);
          }
        }
      }
    } catch (error) {
      console.warn('fetchAssignmentById error', error);
    } finally {
      setLoading(false);
    }
  };

  const validate = () => {
    const newErrors = {};
    if (!title.trim()) {
      newErrors.title = 'Title is required.';
    }
    if (!selectedCourseId) {
      newErrors.course = 'Please select a course.';
    }
    if (estimatedMinutes && isNaN(Number(estimatedMinutes))) {
      newErrors.estimatedMinutes = 'Enter a valid number of minutes.';
    }
    if (estimatedMinutes && Number(estimatedMinutes) < 0) {
      newErrors.estimatedMinutes = 'Minutes must be 0 or greater.';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    if (!selectedCourseId) {
      Alert.alert('Error', 'Please select a course.');
      return;
    }

    const payload = {
      course_id: selectedCourseId,
      title: title.trim(),
      description: description.trim(),
      due_date: dueDate,
      estimated_minutes: estimatedMinutes ? Number(estimatedMinutes) : 0,
    };

    try {
      setLoading(true);
      if (assignmentId) {
        await updateAssignment(assignmentId, payload);
      } else {
        await insertAssignment(payload);
      }
      navigation.goBack();
    } catch (error) {
      console.warn('save assignment error', error);
      Alert.alert('Error', 'Failed to save assignment. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDateChange = (event, selectedDate) => {
    if (Platform.OS !== 'ios') {
      setShowDatePicker(false);
    }
    if (selectedDate) {
      const timestamp = selectedDate.setHours(0, 0, 0, 0);
      setDueDate(timestamp);
      if (Platform.OS === 'web') {
        setWebDateText(format(selectedDate, 'yyyy-MM-dd'));
      }
    }
  };

  const handleWebDateChange = (value) => {
    setWebDateText(value);
    if (!value) {
      setDueDate(null);
      return;
    }
    try {
      const parsed = parseISO(value);
      setDueDate(parsed.setHours(0, 0, 0, 0));
    } catch (error) {
      // ignore parsing error, user may still be typing
    }
  };

  const removeDueDate = () => {
    setDueDate(null);
    setWebDateText('');
  };

  const isWeb = Platform.OS === 'web';
  const saveLabel = isEditMode ? 'Update Assignment' : 'Save Assignment';

  if (!isAdmin) {
    return (
      <View style={[styles.readOnlyContainer, { backgroundColor: COLORS.background }]}>
        <Text style={styles.readOnlyText}>
          Assignment management is restricted to admins. You can review assignments from the list view.
        </Text>
        <Button mode="contained" onPress={() => navigation.goBack()} style={styles.submit}>
          Go Back
        </Button>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: COLORS.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Menu
          visible={courseMenuVisible}
          onDismiss={() => setCourseMenuVisible(false)}
          anchor={
            <Button
              mode="outlined"
              onPress={() => setCourseMenuVisible(true)}
              style={styles.input}
              disabled={isEditMode}
              accessibilityLabel="Select course"
            >
              {selectedCourseTitle || 'Select Course *'}
            </Button>
          }
        >
          {courses.map((course) => (
            <Menu.Item
              key={course.id}
              onPress={() => {
                setSelectedCourseId(course.id);
                setSelectedCourseTitle(course.title);
                setCourseMenuVisible(false);
                if (errors.course) {
                  setErrors({ ...errors, course: '' });
                }
              }}
              title={course.title}
              titleStyle={{ color: COLORS.strong }}
            />
          ))}
        </Menu>
        {errors.course ? (
          <HelperText type="error" visible={Boolean(errors.course)}>
            {errors.course}
          </HelperText>
        ) : null}
        {selectedCourseTitle && !isEditMode ? (
          <Text variant="labelSmall" style={[styles.sectionLabel, { color: COLORS.muted }]}>
            Selected: {selectedCourseTitle}
          </Text>
        ) : null}
        {isEditMode && selectedCourseTitle ? (
          <Text variant="labelMedium" style={[styles.sectionLabel, { color: COLORS.muted }]}>
            Course: {selectedCourseTitle}
          </Text>
        ) : null}
        <TextInput
          label="Title *"
          value={title}
          onChangeText={setTitle}
          style={[styles.input, { backgroundColor: COLORS.surface }]}
          accessibilityLabel="Assignment title"
          mode="outlined"
          error={!!errors.title}
        />
        <HelperText type="error" visible={Boolean(errors.title)}>
          {errors.title}
        </HelperText>

        <TextInput
          label="Description"
          value={description}
          onChangeText={setDescription}
          style={[styles.input, { backgroundColor: COLORS.surface }]}
          multiline
          numberOfLines={3}
          accessibilityLabel="Assignment description"
          mode="outlined"
        />

        {isWeb ? (
          <>
            <TextInput
              label="Due date"
              value={webDateText}
              placeholder="YYYY-MM-DD"
              onChangeText={handleWebDateChange}
              style={[styles.input, { backgroundColor: COLORS.surface }]}
              accessibilityLabel="Due date"
              mode="outlined"
            />
            <HelperText type="info" visible={!!dueDate}>
              {dueDate ? `Selected: ${formatDisplayDate(dueDate)}` : ''}
            </HelperText>
          </>
        ) : (
          <>
            <Button
              mode="outlined"
              onPress={() => setShowDatePicker(true)}
              accessibilityLabel="Select due date"
              style={styles.input}
            >
              {dueDate ? `Due: ${formatDisplayDate(dueDate)}` : 'Pick due date'}
            </Button>
            {showDatePicker && (
              <DateTimePicker
                value={dueDate ? new Date(dueDate) : new Date()}
                mode="date"
                display={Platform.OS === 'ios' ? 'inline' : 'default'}
                onChange={handleDateChange}
              />
            )}
          </>
        )}

        {!!dueDate && (
          <Button
            compact
            mode="text"
            onPress={removeDueDate}
            accessibilityLabel="Clear due date"
            style={styles.clearButton}
          >
            Clear due date
          </Button>
        )}

        <TextInput
          label="Estimated minutes"
          value={estimatedMinutes}
          onChangeText={setEstimatedMinutes}
          style={[styles.input, { backgroundColor: COLORS.surface }]}
          keyboardType="numeric"
          inputMode="numeric"
          accessibilityLabel="Estimated minutes to complete assignment"
          mode="outlined"
          error={!!errors.estimatedMinutes}
        />
        <HelperText type="error" visible={Boolean(errors.estimatedMinutes)}>
          {errors.estimatedMinutes}
        </HelperText>

        <Button
          mode="contained"
          onPress={handleSubmit}
          loading={loading}
          disabled={loading}
          accessibilityLabel={saveLabel}
          style={[styles.submit, { borderRadius: 999, backgroundColor: COLORS.primary }]}
          contentStyle={styles.buttonContent}
          labelStyle={{ fontWeight: '600' }}
        >
          {saveLabel}
        </Button>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}




