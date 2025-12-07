import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback, useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { Appbar, Button, Card, Text } from 'react-native-paper';
import ProgressTracker from '../../components/ProgressTracker';
import StudyGoals from '../../components/StudyGoals';
import StudyTimer from '../../components/StudyTimer';
import { useTheme } from '../../context/ThemeContext';
import { useTimer } from '../../context/TimerContext';
import { useColors } from '../../hooks/useColors';
import { run } from '../db/sqlite';

export default function StudyScreen({ navigation, route }) {
  const COLORS = useColors();
  const { isDark } = useTheme();

  const styles = StyleSheet.create({
      container: {
        flex: 1,
        backgroundColor: COLORS.background,
      },
      header: {
        backgroundColor: isDark ? COLORS.background : COLORS.primary,
        elevation: 4,
      },
      headerTitle: {
        color: isDark ? COLORS.strong : '#fff',
        fontWeight: '700',
      },
      tabContainer: {
        flexDirection: 'row',
        padding: 16,
        backgroundColor: isDark ? 'transparent' : COLORS.surface,
        borderBottomWidth: isDark ? 0 : 1,
        borderBottomColor: COLORS.divider,
        gap: 8,
      },
      tabButton: {
        flex: 1,
        borderRadius: 20,
      },
      runningIndicator: {
        borderColor: '#FF6B6B',
        borderWidth: 2,
      },
      content: {
        flex: 1,
      },
      scrollContent: {
        paddingBottom: 20,
      },
      tabContent: {
        flex: 1,
      },
      infoCard: {
        margin: 16,
        marginBottom: 8,
        borderRadius: 16,
        elevation: 3,
        backgroundColor: COLORS.surface,
      },
      infoTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: COLORS.strong,
        marginBottom: 8,
      },
      infoText: {
        fontSize: 14,
        color: COLORS.muted,
        lineHeight: 20,
      },
      tipsCard: {
        margin: 16,
        marginTop: 8,
        borderRadius: 16,
        elevation: 3,
        backgroundColor: COLORS.surface,
      },
      tipsTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: COLORS.strong,
        marginBottom: 12,
      },
      tipText: {
        fontSize: 14,
        color: COLORS.muted,
        marginBottom: 6,
        lineHeight: 18,
      },
    });
  
  const [activeTab, setActiveTab] = useState(route?.params?.initialTab || 'timer');
  const [currentAssignment, setCurrentAssignment] = useState(null);
  const { timerState } = useTimer();

  // Handle route param changes (when navigating to same screen with different params)
  React.useEffect(() => {
    if (route?.params?.initialTab) {
      console.log('Setting active tab to:', route.params.initialTab);
      setActiveTab(route.params.initialTab);
      // Clear the param after using it to allow re-triggering
      navigation.setParams({ initialTab: undefined });
    }
  }, [route?.params?.initialTab, route?.params?.goalId, route?.params?.timestamp]);

  useFocusEffect(
    useCallback(() => {
      // Load any active study session or recent assignment
      loadCurrentAssignment();
      
      // Set initial tab if provided in route params
      if (route?.params?.initialTab) {
        setActiveTab(route.params.initialTab);
      }
    }, [route?.params?.initialTab])
  );

  const loadCurrentAssignment = async () => {
    // This could load the most recent assignment or one in progress
    // For now, we'll leave it empty and let users start fresh sessions
  };

  const handleTimerStateChange = (state) => {
    // Timer state is now managed globally, this is just for local updates if needed
  };

  const handleTabChange = (newTab) => {
    // Show warning if timer is running
    if (timerState.isRunning && newTab !== 'timer') {
      Alert.alert(
        'Timer Running',
        'Your study timer is currently running. It will be paused when you switch tabs.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Continue', onPress: () => setActiveTab(newTab) }
        ]
      );
    } else {
      setActiveTab(newTab);
    }
  };

  const handleSessionComplete = async (sessionData) => {
    try {
      // Save study session to database
      const sessionId = Date.now().toString();
      await run(
        `INSERT INTO study_sessions (id, assignment_id, course_id, start_time, end_time, duration_minutes, session_type, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          sessionId,
          sessionData.assignmentId || null,
          sessionData.courseId || null,
          Date.now() - (sessionData.duration * 60 * 1000),
          Date.now(),
          sessionData.duration,
          sessionData.sessionType || 'study',
          Date.now()
        ]
      );

      // Update assignment study time if applicable
      if (sessionData.assignmentId) {
        await run(
          `UPDATE assignments 
           SET study_time_minutes = COALESCE(study_time_minutes, 0) + ? 
           WHERE id = ?`,
          [sessionData.duration, sessionData.assignmentId]
        );
      }

      console.log('Study session saved successfully');
    } catch (error) {
      console.warn('Error saving study session:', error);
    }
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'timer':
        return (
          <View style={styles.tabContent}>
            <Card style={styles.infoCard}>
              <Card.Content>
                <Text style={styles.infoTitle}>Pomodoro Study Timer</Text>
                <Text style={styles.infoText}>
                  Use the Pomodoro Technique to boost your focus and productivity. 
                  Work for 25 minutes, then take a 5-minute break. After 4 sessions, take a longer 15-minute break.
                </Text>
              </Card.Content>
            </Card>

            <StudyTimer
              assignmentId={currentAssignment?.id}
              courseId={currentAssignment?.course_id}
              onSessionComplete={handleSessionComplete}
              onTimerStateChange={handleTimerStateChange}
              goalId={route?.params?.goalId}
              autoStart={route?.params?.autoStart}
            />

            <Card style={styles.tipsCard}>
              <Card.Content>
                <Text style={styles.tipsTitle}>Study Tips</Text>
                <Text style={styles.tipText}>• Find a quiet, distraction-free environment</Text>
                <Text style={styles.tipText}>• Keep your phone in another room</Text>
                <Text style={styles.tipText}>• Stay hydrated and take breaks</Text>
                <Text style={styles.tipText}>• Use the break time to stretch or walk</Text>
              </Card.Content>
            </Card>
          </View>
        );

      case 'progress':
        return (
          <View style={styles.tabContent}>
            <ProgressTracker />
          </View>
        );

      case 'goals':
        return (
          <View style={styles.tabContent}>
            <StudyGoals navigation={navigation} />
          </View>
        );

      default:
        return null;
    }
  };

  return (
    <View style={styles.container}>
      <Appbar.Header style={styles.header}>
        <Appbar.BackAction onPress={() => navigation.goBack()} />
        <Appbar.Content title="Study Hub" titleStyle={styles.headerTitle} />
        <Appbar.Action
          icon="plus"
          onPress={() => navigation.navigate('StudyGoalForm')}
          accessibilityLabel="Add study goal"
        />
      </Appbar.Header>

      <View style={styles.tabContainer}>
        <Button
          mode={isDark ? 'outlined' : (activeTab === 'timer' ? 'contained' : 'outlined')}
          onPress={() => handleTabChange('timer')}
          style={[styles.tabButton, timerState.isRunning && activeTab !== 'timer' && styles.runningIndicator]}
          icon="timer"
          compact
        >
          Timer {timerState.isRunning && activeTab !== 'timer' ? '●' : ''}
        </Button>
        <Button
          mode={isDark ? 'outlined' : (activeTab === 'progress' ? 'contained' : 'outlined')}
          onPress={() => handleTabChange('progress')}
          style={styles.tabButton}
          icon="chart-line"
          compact
        >
          Progress
        </Button>
        <Button
          mode={isDark ? 'outlined' : (activeTab === 'goals' ? 'contained' : 'outlined')}
          onPress={() => handleTabChange('goals')}
          style={styles.tabButton}
          icon="target"
          compact
        >
          Goals
        </Button>
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.scrollContent}>
        {renderContent()}
      </ScrollView>
    </View>
  );
}



