import { useFocusEffect } from '@react-navigation/native';
import { format } from 'date-fns';
import { useCallback, useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { Button, Card, FAB, IconButton, ProgressBar, Text } from 'react-native-paper';
import { useTimer } from '../context/TimerContext';
import { useColors } from '../hooks/useColors';
import { getAll, run } from '../navigation/db/sqlite';

export default function StudyGoals({ navigation }) {
  const COLORS = useColors();
  
  const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: COLORS.background },
    emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
    emptyText: { fontSize: 16, color: COLORS.muted, textAlign: 'center', marginBottom: 16 },
    goalCard: { margin: 16, marginBottom: 8, borderRadius: 16, elevation: 3, backgroundColor: COLORS.surface },
    goalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
    goalInfo: { flex: 1, marginRight: 8 },
    goalActions: { flexDirection: 'row', alignItems: 'center' },
    goalTitle: { fontSize: 18, fontWeight: '700', color: COLORS.strong },
    goalDescription: { fontSize: 14, color: COLORS.muted, marginTop: 4 },
    progressSection: { marginTop: 8 },
    progressInfo: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
    progressText: { fontSize: 16, fontWeight: '600', color: COLORS.strong },
    progressPercent: { fontSize: 14, fontWeight: '600' },
    progressBar: { height: 8, borderRadius: 4, marginBottom: 8 },
    statsRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
    statItem: { alignItems: 'center' },
    statValue: { fontSize: 16, fontWeight: '600', color: COLORS.primary },
    statLabel: { fontSize: 12, color: COLORS.muted, marginTop: 4 },
    deadlineSection: { marginTop: 8 },
    deadlineText: { fontSize: 12, fontWeight: '500' },
    completedBadge: { marginTop: 12, padding: 8, backgroundColor: COLORS.primary + '20', borderRadius: 8, alignItems: 'center' },
    completedText: { fontSize: 14, fontWeight: '600', color: COLORS.primary },
    actionSection: { marginTop: 12 },
    startButton: { borderRadius: 20, borderColor: COLORS.primary },
    timerControls: { flexDirection: 'row', gap: 8, width: '100%' },
    timerButton: { borderRadius: 20, borderColor: COLORS.primary },
    viewButton: { borderRadius: 20 },
    emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 60 },
    emptyTitle: { fontSize: 20, fontWeight: '700', color: COLORS.strong, marginBottom: 8 },
    scrollContent: { paddingBottom: 80 },
    sectionTitle: { fontSize: 18, fontWeight: '700', color: COLORS.muted, marginTop: 24, marginBottom: 16, marginLeft: 16 },
    centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    fab: { position: 'absolute', margin: 16, right: 0, bottom: 0, backgroundColor: COLORS.primary },
  });
  
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Use timer context
  const { timerState, updateTimerState } = useTimer();
  
  const handleStartTimer = () => {
    updateTimerState({ isRunning: true, sessionActive: true });
  };
  
  const handlePauseTimer = () => {
    updateTimerState({ isRunning: false });
  };

  // Refresh goals whenever the Goals tab is focused
  useFocusEffect(
    useCallback(() => {
      loadGoals();
    }, [])
  );

  const loadGoals = async () => {
    try {
      const goalsData = await getAll(
        `SELECT * FROM study_goals ORDER BY completed ASC, deadline ASC`
      );
      
      // Update current hours for each goal
      const updatedGoals = await Promise.all(
        goalsData.map(async (goal) => {
          const studyData = await getAll(
            `SELECT SUM(duration_minutes) as total FROM study_sessions 
             WHERE start_time >= ?`,
            [goal.created_at]
          );
          
          const currentMinutes = studyData[0]?.total || 0;
          const currentHours = Math.round((currentMinutes / 60) * 10) / 10;
          
          // Update the goal in database
          await run(
            `UPDATE study_goals SET current_hours = ? WHERE id = ?`,
            [currentHours, goal.id]
          );
          
          return { ...goal, current_hours: currentHours };
        })
      );
      
      setGoals(updatedGoals);
    } catch (error) {
      console.warn('Error loading goals:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteGoal = async (goalId) => {
    try {
      await run(
        `UPDATE study_goals SET completed = 1 WHERE id = ?`,
        [goalId]
      );
      
      Alert.alert(
        'Congratulations! 🎉',
        'You\'ve completed your study goal!',
        [{ text: 'Awesome!', onPress: loadGoals }]
      );
    } catch (error) {
      console.warn('Error completing goal:', error);
    }
  };

  const handleDeleteGoal = (goalId, goalTitle) => {
    Alert.alert(
      'Delete Goal',
      `Are you sure you want to delete "${goalTitle}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await run(`DELETE FROM study_goals WHERE id = ?`, [goalId]);
              loadGoals();
            } catch (error) {
              console.warn('Error deleting goal:', error);
            }
          }
        }
      ]
    );
  };

  const getGoalStatus = (goal) => {
    const progress = Math.min((goal.current_hours / goal.target_hours) * 100, 100);
    const isOverdue = goal.deadline && new Date(goal.deadline) < new Date() && !goal.completed;
    const isCompleted = goal.completed || progress >= 100;
    
    return { progress, isOverdue, isCompleted };
  };

  const renderGoal = (goal) => {
    const { progress, isOverdue, isCompleted } = getGoalStatus(goal);
    const isThisGoalActive = timerState.sessionActive && timerState.activeGoalId === goal.id;
    
    return (
      <Card key={goal.id} style={styles.goalCard}>
        <Card.Content>
          <View style={styles.goalHeader}>
            <View style={styles.goalInfo}>
              <Text style={styles.goalTitle}>{goal.title}</Text>
              {goal.description && (
                <Text style={styles.goalDescription}>{goal.description}</Text>
              )}
            </View>
            
            <View style={styles.goalActions}>
              {isCompleted && !goal.completed && (
                <IconButton
                  icon="check-circle"
                  iconColor={COLORS.primary}
                  onPress={() => handleCompleteGoal(goal.id)}
                />
              )}
              <IconButton
                icon="delete"
                iconColor={COLORS.accentCoral}
                onPress={() => handleDeleteGoal(goal.id, goal.title)}
              />
            </View>
          </View>

          <View style={styles.progressSection}>
            <View style={styles.progressInfo}>
              <Text style={styles.progressText}>
                {goal.current_hours}h / {goal.target_hours}h
              </Text>
              <Text style={[
                styles.progressPercent,
                { color: isCompleted ? COLORS.primary : COLORS.muted }
              ]}>
                {Math.round(progress)}%
              </Text>
            </View>
            
            <ProgressBar
              progress={progress / 100}
              color={isOverdue ? COLORS.accentCoral : 
                     isCompleted ? COLORS.primary : COLORS.accent}
              style={styles.progressBar}
            />
          </View>

          {goal.deadline && (
            <View style={styles.deadlineSection}>
              <Text style={[
                styles.deadlineText,
                { color: isOverdue ? COLORS.accentCoral : COLORS.muted }
              ]}>
                {isOverdue ? 'Overdue: ' : 'Due: '}
                {format(new Date(goal.deadline), 'MMM d, yyyy')}
              </Text>
            </View>
          )}

          {isCompleted ? (
            <View style={styles.completedBadge}>
              <Text style={styles.completedText}>✅ Completed!</Text>
            </View>
          ) : (
            <View style={styles.actionSection}>
              {isThisGoalActive ? (
                <View style={styles.timerControls}>
                  <Button
                    mode={timerState.isRunning ? "outlined" : "contained"}
                    onPress={() => {
                      try {
                        if (timerState.isRunning) {
                          handlePauseTimer();
                        } else {
                          handleStartTimer();
                        }
                        if (navigation && navigation.setParams) {
                          navigation.setParams({ 
                            initialTab: 'timer',
                            goalId: goal.id,
                            goalTitle: goal.title,
                            timestamp: Date.now()
                          });
                        } else if (navigation && navigation.navigate) {
                          navigation.navigate('Study', { 
                            initialTab: 'timer',
                            goalId: goal.id,
                            goalTitle: goal.title
                          });
                        }
                      } catch (error) {
                        console.error('Timer control error:', error);
                      }
                    }}
                    style={[styles.timerButton, { flex: 1 }]}
                    icon={timerState.isRunning ? "pause" : "play"}
                    compact
                  >
                    {timerState.isRunning ? 'Pause Timer' : 'Resume Timer'}
                  </Button>
                  <Button
                    mode="text"
                    onPress={() => {
                      console.log('View Timer pressed for goal:', goal.id);
                      if (navigation && navigation.setParams) {
                        // If already on Study screen, just change the tab
                        navigation.setParams({ 
                          initialTab: 'timer',
                          goalId: goal.id,
                          goalTitle: goal.title,
                          timestamp: Date.now()
                        });
                      } else if (navigation && navigation.navigate) {
                        navigation.navigate('Study', { 
                          initialTab: 'timer',
                          goalId: goal.id,
                          goalTitle: goal.title
                        });
                      } else {
                        Alert.alert('Navigation Error', 'Unable to navigate to Study screen');
                      }
                    }}
                    style={styles.viewButton}
                    icon="timer"
                    compact
                  >
                    View Timer
                  </Button>
                </View>
              ) : (
                <Button
                  mode="outlined"
                  onPress={() => {
                    console.log('Start Study Session pressed for goal:', goal.id);
                    try {
                      // Set this goal as the active goal in timer state
                      updateTimerState({ activeGoalId: goal.id });
                      
                      if (navigation && navigation.setParams) {
                        navigation.setParams({ 
                          initialTab: 'timer',
                          goalId: goal.id,
                          goalTitle: goal.title,
                          timestamp: Date.now()
                        });
                      } else if (navigation && navigation.navigate) {
                        navigation.navigate('Study', { 
                          initialTab: 'timer',
                          goalId: goal.id,
                          goalTitle: goal.title
                        });
                      } else {
                        Alert.alert('Navigation Error', 'Navigation object is not available');
                      }
                    } catch (error) {
                      console.error('Navigation error:', error);
                      Alert.alert('Navigation Error', 'Failed to navigate to Study screen');
                    }
                  }}
                  style={styles.startButton}
                  icon="timer"
                  compact
                >
                  Start Study Session
                </Button>
              )}
            </View>
          )}
        </Card.Content>
      </Card>
    );
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <Text>Loading goals...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {goals.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>No Study Goals Yet</Text>
            <Text style={styles.emptyText}>
              Set study goals to track your progress and stay motivated!
            </Text>
          </View>
        ) : (
          <>
            {goals.filter(g => !g.completed).map(renderGoal)}
            
            {goals.some(g => g.completed) && (
              <>
                <Text style={styles.sectionTitle}>Completed Goals</Text>
                {goals.filter(g => g.completed).map(renderGoal)}
              </>
            )}
          </>
        )}
      </ScrollView>

      <FAB
        icon="plus"
        label="Add Goal"
        style={styles.fab}
        onPress={() => navigation?.navigate('StudyGoalForm')}
      />
    </View>
  );
}

/* Moved styles inside component
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 80,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  goalCard: {
    marginBottom: 16,
    borderRadius: 16,
    elevation: 3,
    backgroundColor: COLORS.surface,
  },
  goalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  goalInfo: {
    flex: 1,
  },
  goalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.strong,
    marginBottom: 4,
  },
  goalDescription: {
    fontSize: 14,
    color: COLORS.muted,
    lineHeight: 20,
  },
  goalActions: {
    flexDirection: 'row',
  },
  progressSection: {
    marginBottom: 12,
  },
  progressInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  progressText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.strong,
  },
  progressPercent: {
    fontSize: 14,
    fontWeight: '600',
  },
  progressBar: {
    height: 8,
    borderRadius: 4,
  },
  deadlineSection: {
    marginTop: 8,
  },
  deadlineText: {
    fontSize: 12,
    fontWeight: '500',
  },
  completedBadge: {
    marginTop: 12,
    padding: 8,
    backgroundColor: COLORS.primary + '20',
    borderRadius: 8,
    alignItems: 'center',
  },
  completedText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
  },
  actionSection: {
    marginTop: 12,
    alignItems: 'center',
  },
  startButton: {
    borderRadius: 20,
    borderColor: COLORS.primary,
  },
  timerControls: {
    flexDirection: 'row',
    gap: 8,
    width: '100%',
  },
  timerButton: {
    borderRadius: 20,
    borderColor: COLORS.primary,
  },
  viewButton: {
    borderRadius: 20,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.strong,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 16,
    color: COLORS.muted,
    textAlign: 'center',
    lineHeight: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.muted,
    marginTop: 24,
    marginBottom: 16,
  },
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    backgroundColor: COLORS.primary,
  },
});

*/