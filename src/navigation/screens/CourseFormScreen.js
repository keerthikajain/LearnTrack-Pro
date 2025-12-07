import React, { useContext, useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { Button, HelperText, Text, TextInput } from 'react-native-paper';
import { useColors } from '../../hooks/useColors';
import { fetchCourseById, insertCourse, updateCourse } from '../db/queries';
import { UserRoleContext } from '../UserRoleContext';

export default function CourseFormScreen({ navigation, route }) {
  const COLORS = useColors();

  const styles = StyleSheet.create({
    container: { flex: 1 },
    readOnlyContainer: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 24,
    },
    scrollContent: { padding: 16 },
    readOnlyText: {
      textAlign: 'center',
      color: COLORS.muted,
      marginBottom: 12,
      lineHeight: 20,
    },
    input: {
      marginBottom: 8,
      backgroundColor: COLORS.surface,
    },
    saveButton: {
      marginTop: 24,
      borderRadius: 999,
      backgroundColor: COLORS.primary,
    },
    buttonContent: {
      height: 50,
    },
  });
  
  const { id } = route.params || {};
  const isEditMode = !!id;
  const [title, setTitle] = useState('');
  const [code, setCode] = useState('');
  const [expectedHours, setExpectedHours] = useState('');
  const [color, setColor] = useState('#41C6C0');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const userRole = useContext(UserRoleContext);
  const isAdmin = userRole === 'admin';

  useEffect(() => {
    if (id) {
      load();
      navigation.setOptions({ title: 'Edit Course' });
    } else {
      navigation.setOptions({ title: 'Add Course' });
    }
  }, [id, navigation]);

  async function load() {
    try {
      const course = await fetchCourseById(id);
      if (course) {
        setTitle(course.title || '');
        setCode(course.code || '');
        setExpectedHours(String(course.expected_hours || ''));
        setColor(course.color || '#41C6C0');
      }
    } catch (err) {
      console.warn('load course error', err);
    }
  }

  function validate() {
    const e = {};
    if (!title.trim()) {
      e.title = 'Title is required';
    }
    if (expectedHours && isNaN(Number(expectedHours))) {
      e.expectedHours = 'Enter a valid number';
    }
    if (expectedHours && Number(expectedHours) < 0) {
      e.expectedHours = 'Hours must be 0 or greater';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSave() {
    if (!validate()) return;

    setLoading(true);
    try {
      const payload = {
        title: title.trim(),
        code: code.trim() || '',
        expected_hours: Number(expectedHours || 0),
        color: color || '#41C6C0',
      };

      if (isEditMode) {
        await updateCourse(id, payload);
      } else {
        await insertCourse(payload);
      }
      navigation.goBack();
    } catch (err) {
      console.warn('save course error', err);
      // Error handling could show an alert here
    } finally {
      setLoading(false);
    }
  }

  if (!isAdmin) {
    return (
      <View style={[styles.readOnlyContainer, { backgroundColor: COLORS.background }]}>
        <Text style={styles.readOnlyText}>
          Students have read-only access. Please contact an admin if a course needs changes.
        </Text>
        <Button mode="contained" onPress={() => navigation.goBack()} style={styles.saveButton}>
          Go Back
        </Button>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.container, { backgroundColor: COLORS.background }]}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <TextInput
          label="Course Title *"
          value={title}
          onChangeText={setTitle}
          mode="outlined"
          style={styles.input}
          accessibilityLabel="Course title input"
          error={!!errors.title}
        />
        <HelperText type="error" visible={!!errors.title}>
          {errors.title}
        </HelperText>

        <TextInput
          label="Course Code (optional)"
          value={code}
          onChangeText={setCode}
          mode="outlined"
          style={styles.input}
          accessibilityLabel="Course code input"
        />

        <TextInput
          label="Expected Hours per Week (optional)"
          value={expectedHours}
          onChangeText={setExpectedHours}
          keyboardType="numeric"
          mode="outlined"
          style={styles.input}
          accessibilityLabel="Expected hours input"
          error={!!errors.expectedHours}
        />
        <HelperText type="error" visible={!!errors.expectedHours}>
          {errors.expectedHours}
        </HelperText>

        <TextInput
          label="Color (optional, hex code)"
          value={color}
          onChangeText={setColor}
          mode="outlined"
          style={styles.input}
          accessibilityLabel="Course color input"
          placeholder="#41C6C0"
        />

        <Button
          mode="contained"
          onPress={handleSave}
          loading={loading}
          disabled={loading}
          style={styles.saveButton}
          contentStyle={styles.buttonContent}
          accessibilityLabel={isEditMode ? 'Update course' : 'Create course'}
        >
          {isEditMode ? 'Update Course' : 'Create Course'}
        </Button>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}




