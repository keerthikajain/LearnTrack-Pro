import DateTimePicker from '@react-native-community/datetimepicker';
import { format } from 'date-fns';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { Button, Card, Text, TextInput, Title } from 'react-native-paper';
import { useColors } from '../../hooks/useColors';
import { run } from '../db/sqlite';

export default function StudyGoalForm({ navigation, route }) {
  const COLORS = useColors();

  const styles = StyleSheet.create({
      container: {
        flex: 1,
        backgroundColor: COLORS.background,
      },
      content: {
        padding: 16,
        paddingBottom: 40,
      },
      formCard: {
        borderRadius: 16,
        elevation: 3,
        backgroundColor: COLORS.surface,
        marginBottom: 16,
      },
      formTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: COLORS.strong,
        marginBottom: 20,
      },
      input: {
        marginBottom: 16,
        backgroundColor: COLORS.surface,
      },
      errorText: {
        color: COLORS.accentCoral,
        fontSize: 12,
        marginTop: -12,
        marginBottom: 8,
      },
      dateSection: {
        marginBottom: 16,
      },
      dateLabel: {
        fontSize: 16,
        fontWeight: '600',
        color: COLORS.strong,
        marginBottom: 8,
      },
      dateButton: {
        borderColor: COLORS.muted,
      },
      dateButtonContent: {
        height: 48,
        justifyContent: 'center',
      },
      presetsCard: {
        borderRadius: 16,
        elevation: 3,
        backgroundColor: COLORS.surface,
        marginBottom: 16,
      },
      presetsTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: COLORS.strong,
        marginBottom: 4,
      },
      presetsSubtitle: {
        fontSize: 14,
        color: COLORS.muted,
        marginBottom: 16,
      },
      presetsGrid: {
        gap: 8,
      },
      presetButton: {
        marginBottom: 8,
        borderColor: COLORS.primary,
      },
      presetButtonContent: {
        height: 60,
        justifyContent: 'flex-start',
        alignItems: 'flex-start',
        paddingHorizontal: 16,
      },
      presetContent: {
        alignItems: 'flex-start',
      },
      presetTitle: {
        fontSize: 14,
        fontWeight: '600',
        color: COLORS.strong,
      },
      presetDetails: {
        fontSize: 12,
        color: COLORS.muted,
        marginTop: 2,
      },
      actions: {
        flexDirection: 'row',
        gap: 12,
        marginTop: 8,
      },
      actionButton: {
        flex: 1,
        borderRadius: 24,
      },
      saveButton: {
        backgroundColor: COLORS.primary,
      },
    });
  
  const { goalId } = route.params || {};
  const isEditing = !!goalId;

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    targetHours: '',
    deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days from now
  });
  
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.title.trim()) {
      newErrors.title = 'Goal title is required';
    }
    
    if (!formData.targetHours || isNaN(formData.targetHours) || parseFloat(formData.targetHours) <= 0) {
      newErrors.targetHours = 'Please enter a valid target hours (greater than 0)';
    }
    
    if (formData.deadline <= new Date()) {
      newErrors.deadline = 'Deadline must be in the future';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validateForm()) return;
    
    setLoading(true);
    try {
      const goalData = {
        id: goalId || Date.now().toString(),
        title: formData.title.trim(),
        description: formData.description.trim(),
        target_hours: parseFloat(formData.targetHours),
        deadline: formData.deadline.getTime(),
        created_at: Date.now()
      };

      if (isEditing) {
        await run(
          `UPDATE study_goals SET title = ?, description = ?, target_hours = ?, deadline = ? WHERE id = ?`,
          [goalData.title, goalData.description, goalData.target_hours, goalData.deadline, goalId]
        );
      } else {
        await run(
          `INSERT INTO study_goals (id, title, description, target_hours, current_hours, deadline, completed, created_at)
           VALUES (?, ?, ?, ?, 0, ?, 0, ?)`,
          [goalData.id, goalData.title, goalData.description, goalData.target_hours, goalData.deadline, goalData.created_at]
        );
      }

      // Navigate back and trigger refresh
      navigation.navigate('Study', { 
        initialTab: 'goals',
        refresh: true,
        timestamp: Date.now()
      });
    } catch (error) {
      console.warn('Error saving goal:', error);
      Alert.alert('Error', 'Failed to save goal. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDateChange = (event, selectedDate) => {
    setShowDatePicker(false);
    if (selectedDate) {
      setFormData(prev => ({ ...prev, deadline: selectedDate }));
    }
  };

  const getQuickGoalPresets = () => [
    { title: 'Daily Study Habit', hours: 1, days: 30, description: 'Study 1 hour daily for a month' },
    { title: 'Weekly Deep Dive', hours: 10, days: 7, description: 'Intensive 10-hour study week' },
    { title: 'Monthly Marathon', hours: 40, days: 30, description: 'Complete 40 hours of study this month' },
    { title: 'Exam Preparation', hours: 20, days: 14, description: 'Focused exam prep over 2 weeks' }
  ];

  const applyPreset = (preset) => {
    const deadline = new Date(Date.now() + preset.days * 24 * 60 * 60 * 1000);
    setFormData({
      title: preset.title,
      description: preset.description,
      targetHours: preset.hours.toString(),
      deadline
    });
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Card style={styles.formCard}>
        <Card.Content>
          <Title style={styles.formTitle}>
            {isEditing ? 'Edit Study Goal' : 'Create Study Goal'}
          </Title>

          <TextInput
            label="Goal Title *"
            value={formData.title}
            onChangeText={(text) => setFormData(prev => ({ ...prev, title: text }))}
            style={styles.input}
            mode="outlined"
            error={!!errors.title}
            placeholder="e.g., Master React Native"
          />
          {errors.title && <Text style={styles.errorText}>{errors.title}</Text>}

          <TextInput
            label="Description (Optional)"
            value={formData.description}
            onChangeText={(text) => setFormData(prev => ({ ...prev, description: text }))}
            style={styles.input}
            mode="outlined"
            multiline
            numberOfLines={3}
            placeholder="Describe your study goal..."
          />

          <TextInput
            label="Target Hours *"
            value={formData.targetHours}
            onChangeText={(text) => setFormData(prev => ({ ...prev, targetHours: text }))}
            style={styles.input}
            mode="outlined"
            keyboardType="numeric"
            error={!!errors.targetHours}
            placeholder="e.g., 20"
          />
          {errors.targetHours && <Text style={styles.errorText}>{errors.targetHours}</Text>}

          <View style={styles.dateSection}>
            <Text style={styles.dateLabel}>Deadline *</Text>
            <Button
              mode="outlined"
              onPress={() => setShowDatePicker(true)}
              style={styles.dateButton}
              contentStyle={styles.dateButtonContent}
            >
              {format(formData.deadline, 'MMM d, yyyy')}
            </Button>
            {errors.deadline && <Text style={styles.errorText}>{errors.deadline}</Text>}
          </View>

          {showDatePicker && (
            <DateTimePicker
              value={formData.deadline}
              mode="date"
              display="default"
              onChange={handleDateChange}
              minimumDate={new Date()}
            />
          )}
        </Card.Content>
      </Card>

      {!isEditing && (
        <Card style={styles.presetsCard}>
          <Card.Content>
            <Title style={styles.presetsTitle}>Quick Goal Presets</Title>
            <Text style={styles.presetsSubtitle}>
              Choose a preset to get started quickly
            </Text>
            
            <View style={styles.presetsGrid}>
              {getQuickGoalPresets().map((preset, index) => (
                <Button
                  key={index}
                  mode="outlined"
                  onPress={() => applyPreset(preset)}
                  style={styles.presetButton}
                  contentStyle={styles.presetButtonContent}
                >
                  <View style={styles.presetContent}>
                    <Text style={styles.presetTitle}>{preset.title}</Text>
                    <Text style={styles.presetDetails}>
                      {preset.hours}h in {preset.days} days
                    </Text>
                  </View>
                </Button>
              ))}
            </View>
          </Card.Content>
        </Card>
      )}

      <View style={styles.actions}>
        <Button
          mode="outlined"
          onPress={() => navigation.goBack()}
          style={styles.actionButton}
          disabled={loading}
        >
          Cancel
        </Button>
        
        <Button
          mode="contained"
          onPress={handleSave}
          style={[styles.actionButton, styles.saveButton]}
          loading={loading}
          disabled={loading}
        >
          {isEditing ? 'Update Goal' : 'Create Goal'}
        </Button>
      </View>
    </ScrollView>
  );
}



