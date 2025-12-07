import React, { useEffect, useState } from 'react';
import { Alert, StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';
import { Card, Text } from 'react-native-paper';
import { useTheme } from '../context/ThemeContext';
import { useTimer } from '../context/TimerContext';
import { useColors } from '../hooks/useColors';

const DEFAULT_WORK_TIME = 25; // 25 minutes
const DEFAULT_BREAK_TIME = 5; // 5 minutes
const DEFAULT_LONG_BREAK_TIME = 15; // 15 minutes

export default function StudyTimer({ 
  assignmentId, 
  courseId, 
  onSessionComplete,
  initialMode = 'study',
  onTimerStateChange,
  goalId,
  autoStart = false
}) {
  const COLORS = useColors();
  const { isDark } = useTheme();
  
  const styles = StyleSheet.create({
    timerCard: { borderRadius: 20, elevation: 4, backgroundColor: COLORS.surface, marginVertical: 8, marginHorizontal: 16 },
    content: { alignItems: 'center', paddingVertical: 24, paddingHorizontal: 20 },
    header: { alignItems: 'center', marginBottom: 20 },
    goalBanner: { backgroundColor: COLORS.accentYellow, borderRadius: 12, padding: 12, marginBottom: 16, width: '100%' },
    goalBannerText: { fontSize: 14, fontWeight: '600', color: COLORS.strong, textAlign: 'center' },
    modeTitle: { fontSize: 20, fontWeight: '700', color: COLORS.strong, textAlign: 'center' },
    timerDisplay: { fontSize: 56, fontWeight: '700', color: COLORS.strong, marginVertical: 20, fontFamily: 'monospace', textAlign: 'center' },
    sessionInfo: { fontSize: 14, color: COLORS.muted, marginBottom: 20, textAlign: 'center' },
    techniqueSelector: { flexDirection: 'row', gap: 12, marginBottom: 20, width: '100%' },
    techniqueButton: { flex: 1, borderRadius: 20, paddingVertical: 12, alignItems: 'center' },
    timeInputDialog: { backgroundColor: COLORS.background, borderRadius: 16, padding: 20, marginVertical: 16, borderWidth: 2, borderColor: COLORS.primary, elevation: 4, width: '100%' },
    dialogTitle: { fontSize: 16, fontWeight: '600', color: COLORS.strong, textAlign: 'center', marginBottom: 16 },
    inputContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.surface, borderRadius: 12, borderWidth: 1, borderColor: COLORS.muted + '40', paddingHorizontal: 16, marginBottom: 16 },
    customInput: { flex: 1, height: 48, fontSize: 18, color: COLORS.strong, textAlign: 'center', fontWeight: '600' },
    inputSuffix: { fontSize: 14, color: COLORS.muted, marginLeft: 8 },
    dialogButtons: { flexDirection: 'row', gap: 12 },
    dialogButtonOutlined: { flex: 1, borderRadius: 20, paddingVertical: 12, alignItems: 'center', borderWidth: 1, borderColor: COLORS.primary },
    dialogButtonContained: { flex: 1, borderRadius: 20, paddingVertical: 12, alignItems: 'center' },
    instructionsCard: { backgroundColor: COLORS.primary + '15', borderRadius: 12, padding: 16, marginVertical: 12, width: '100%' },
    instructionsText: { fontSize: 13, color: COLORS.primary, textAlign: 'center', lineHeight: 18 },
    controls: { flexDirection: 'row', gap: 16, marginVertical: 20, width: '100%' },
    controlButton: { flex: 1, borderRadius: 24, paddingVertical: 16, alignItems: 'center' },
    controlButtonOutlined: { flex: 1, borderRadius: 24, paddingVertical: 16, alignItems: 'center', borderWidth: 1, borderColor: COLORS.primary },
    modeSelector: { flexDirection: 'row', gap: 8, marginTop: 16, width: '100%' },
    modeButton: { flex: 1, borderRadius: 20, paddingVertical: 12, alignItems: 'center' },
    buttonContained: { backgroundColor: COLORS.primary },
    buttonOutlined: { borderWidth: 1, borderColor: COLORS.primary, backgroundColor: 'transparent' },
    buttonText: { fontSize: 14, fontWeight: '600' },
    buttonTextContained: { color: '#fff', fontSize: 14, fontWeight: '600' },
    buttonTextOutlined: { color: COLORS.primary, fontSize: 14, fontWeight: '600' },
  });
  
  const { timerState, updateTimerState, startTimer, pauseTimer } = useTimer();
  
  // Use global timer state
  const timeLeft = timerState.timeLeft;
  const isRunning = timerState.isRunning;
  const mode = timerState.mode || initialMode;
  const sessionCount = timerState.sessionCount || 0;
  const startTime = timerState.startTime;
  const technique = timerState.technique || 'pomodoro';
  
  // Local UI state only
  const [customTime, setCustomTime] = useState('25');
  const [showTimeInput, setShowTimeInput] = useState(false);
  const [pendingMode, setPendingMode] = useState(null);

  // Initialize timer if not already set
  useEffect(() => {
    if (!timerState.sessionActive && timeLeft === 0) {
      updateTimerState({
        timeLeft: DEFAULT_WORK_TIME * 60,
        mode: initialMode,
        technique: 'pomodoro',
        activeGoalId: goalId || null,
        assignmentId: assignmentId || null,
        courseId: courseId || null,
      });
    }
  }, []);

  // Don't auto-start - let user choose technique first
  // useEffect(() => {
  //   if (autoStart && !isRunning && goalId) {
  //     console.log('Auto-starting timer for goal:', goalId);
  //     handleStart();
  //   }
  // }, [autoStart, goalId]);

  // Notify parent about timer state changes
  useEffect(() => {
    if (onTimerStateChange) {
      onTimerStateChange({ 
        isRunning, 
        timeLeft, 
        mode, 
        sessionActive: timerState.sessionActive 
      });
    }
  }, [isRunning, timeLeft, mode, timerState.sessionActive, onTimerStateChange]);

  // Check for timer completion
  useEffect(() => {
    if (timeLeft === 0 && timerState.sessionActive) {
      handleTimerComplete();
    }
  }, [timeLeft, timerState.sessionActive]);

  const handleTimerComplete = () => {
    updateTimerState({ isRunning: false });
    
    if (mode === 'study') {
      const newSessionCount = sessionCount + 1;
      updateTimerState({ sessionCount: newSessionCount });
      
      // Save study session
      if (onSessionComplete && startTime) {
        const duration = Math.round((Date.now() - startTime) / 1000 / 60);
        onSessionComplete({
          assignmentId: timerState.assignmentId || assignmentId,
          courseId: timerState.courseId || courseId,
          duration,
          sessionType: technique === 'pomodoro' ? 'pomodoro' : 'custom',
          goalId: timerState.activeGoalId || goalId
        });
      }

      Alert.alert(
        'Session Complete! 🎉',
        'Great work! Ready for your next session?',
        [{ text: 'OK' }]
      );
    } else {
      Alert.alert(
        'Break Complete! ⚡',
        'Feeling refreshed? Ready to get back to work?',
        [{ text: 'OK' }]
      );
    }
  };

  const getTimeForMode = (mode) => {
    switch (mode) {
      case 'study': return DEFAULT_WORK_TIME * 60;
      case 'break': return DEFAULT_BREAK_TIME * 60;
      case 'longBreak': return DEFAULT_LONG_BREAK_TIME * 60;
      default: return DEFAULT_WORK_TIME * 60;
    }
  };

  const startNewSession = (newMode) => {
    if (technique === 'custom') {
      // Update mode immediately so button colors change
      updateTimerState({ mode: newMode });
      setPendingMode(newMode);
      const defaultTime = newMode === 'study' ? '25' : newMode === 'break' ? '5' : '15';
      setCustomTime(defaultTime);
      setShowTimeInput(true);
    } else {
      updateTimerState({
        mode: newMode,
        timeLeft: getTimeForMode(newMode),
        isRunning: false,
        startTime: null,
      });
    }
  };

  const applyCustomTime = () => {
    const minutes = parseInt(customTime) || 1;
    updateTimerState({
      mode: pendingMode,
      timeLeft: minutes * 60,
      isRunning: false,
      startTime: null,
    });
    setShowTimeInput(false);
    setPendingMode(null);
  };

  const cancelCustomTime = () => {
    setShowTimeInput(false);
    setPendingMode(null);
  };

  const handleStart = () => {
    updateTimerState({ 
      isRunning: true, 
      sessionActive: true,
      startTime: startTime || Date.now(),
      activeGoalId: goalId || timerState.activeGoalId,
      assignmentId: assignmentId || timerState.assignmentId,
      courseId: courseId || timerState.courseId,
    });
  };

  const handlePause = () => {
    updateTimerState({ 
      isRunning: false,
    });
  };

  const handleReset = () => {
    if (technique === 'pomodoro') {
      updateTimerState({ 
        isRunning: false, 
        timeLeft: getTimeForMode(mode), 
        startTime: null,
        sessionActive: false,
        activeGoalId: null,
      });
    } else {
      setPendingMode(mode);
      setCustomTime(Math.floor(timeLeft / 60).toString());
      setShowTimeInput(true);
      updateTimerState({ 
        isRunning: false, 
        startTime: null,
        sessionActive: false,
        activeGoalId: null,
      });
    }
  };

  const handleTechniqueChange = (newTechnique) => {
    const newTimeLeft = newTechnique === 'pomodoro' ? getTimeForMode(mode) : 25 * 60;
    updateTimerState({
      technique: newTechnique,
      isRunning: false,
      startTime: null,
      timeLeft: newTimeLeft,
    });
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const getModeInfo = () => {
    switch (mode) {
      case 'study':
        return { 
          title: technique === 'pomodoro' ? 'Focus Time' : 'Study Session', 
          color: COLORS.primary, 
          icon: 'book-open' 
        };
      case 'break':
        return { 
          title: 'Short Break', 
          color: COLORS.accent, 
          icon: 'coffee' 
        };
      case 'longBreak':
        return { 
          title: 'Long Break', 
          color: '#FF6B6B', 
          icon: 'sleep' 
        };
      default:
        return { 
          title: 'Study Timer', 
          color: COLORS.primary, 
          icon: 'timer' 
        };
    }
  };

  const modeInfo = getModeInfo();

  console.log('Timer rendering:', { timeLeft, isRunning, mode, technique });

  return (
    <Card style={styles.timerCard}>
      <Card.Content style={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.modeTitle}>
            {modeInfo.title}
          </Text>
        </View>

        {/* Goal Info */}
        {goalId && (
          <View style={styles.goalBanner}>
            <Text style={styles.goalBannerText}>
              📚 Studying for goal
            </Text>
          </View>
        )}

        {/* Timer Display */}
        <Text style={styles.timerDisplay}>
          {formatTime(timeLeft)}
        </Text>

        {/* Session Info */}
        <Text style={styles.sessionInfo}>
          Session {sessionCount + 1} • {technique === 'pomodoro' ? 'Pomodoro' : 'Custom'}
        </Text>

        {/* Technique Selector */}
        <View style={styles.techniqueSelector}>
          <TouchableOpacity
            style={[
              styles.techniqueButton,
              technique === 'pomodoro' ? styles.buttonContained : styles.buttonOutlined
            ]}
            onPress={() => handleTechniqueChange('pomodoro')}
          >
            <Text style={[
              styles.buttonText,
              technique === 'pomodoro' ? styles.buttonTextContained : styles.buttonTextOutlined
            ]}>
              Pomodoro
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[
              styles.techniqueButton,
              technique === 'custom' ? styles.buttonContained : styles.buttonOutlined
            ]}
            onPress={() => handleTechniqueChange('custom')}
          >
            <Text style={[
              styles.buttonText,
              technique === 'custom' ? styles.buttonTextContained : styles.buttonTextOutlined
            ]}>
              Custom
            </Text>
          </TouchableOpacity>
        </View>

        {/* Custom Time Input Dialog */}
        {showTimeInput && (() => {
          const pendingColor = pendingMode === 'study' ? COLORS.primary : pendingMode === 'break' ? COLORS.accent : '#FF6B6B';
          return (
            <View style={[
              styles.timeInputDialog,
              { borderColor: pendingColor }
            ]}>
              <Text style={styles.dialogTitle}>
                Set {pendingMode === 'study' ? 'Work' : pendingMode === 'break' ? 'Break' : 'Long Break'} Time
              </Text>
              <View style={styles.inputContainer}>
                <TextInput
                  value={customTime}
                  onChangeText={setCustomTime}
                  keyboardType="numeric"
                  style={styles.customInput}
                  placeholder="25"
                />
                <Text style={styles.inputSuffix}>minutes</Text>
              </View>
              <View style={styles.dialogButtons}>
                <TouchableOpacity
                  style={[
                    styles.dialogButtonOutlined,
                    { borderColor: pendingColor, borderWidth: 2 }
                  ]}
                  onPress={cancelCustomTime}
                >
                  <Text style={[
                    styles.buttonTextOutlined,
                    { color: pendingColor }
                  ]}>Cancel</Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={[
                    styles.dialogButtonContained, 
                    isDark ? { borderWidth: 2, borderColor: pendingColor } : { backgroundColor: pendingColor }
                  ]}
                  onPress={applyCustomTime}
                >
                  <Text style={[
                    isDark ? { color: pendingColor, fontWeight: '600' } : styles.buttonTextContained
                  ]}>Apply</Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        })()}

        {/* Instructions for Custom Mode */}
        {technique === 'custom' && !showTimeInput && (
          <View style={styles.instructionsCard}>
            <Text style={styles.instructionsText}>
              💡 Set your own time for each session. Click Work, Break, or Long Break to choose duration.
            </Text>
          </View>
        )}

        {/* Main Controls */}
        <View style={styles.controls}>
          {!isRunning ? (
            <TouchableOpacity
              style={[
                isDark ? styles.controlButtonOutlined : styles.controlButton,
                isDark ? { borderWidth: 2, borderColor: modeInfo.color } : { backgroundColor: modeInfo.color }
              ]}
              onPress={handleStart}
              disabled={showTimeInput}
            >
              <Text style={{ color: isDark ? modeInfo.color : '#fff', fontWeight: '600' }}>
                Start
              </Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[
                styles.controlButtonOutlined,
                { borderWidth: 2, borderColor: COLORS.muted }
              ]}
              onPress={handlePause}
            >
              <Text style={{ color: COLORS.muted, fontWeight: '600' }}>Pause</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={[
              styles.controlButtonOutlined,
              { borderWidth: 2, borderColor: modeInfo.color }
            ]}
            onPress={handleReset}
            disabled={showTimeInput}
          >
            <Text style={{ color: modeInfo.color, fontWeight: '600' }}>Reset</Text>
          </TouchableOpacity>
        </View>

        {/* Mode Selector */}
        {!showTimeInput && (
          <View style={styles.modeSelector}>
            <TouchableOpacity
              style={[
                styles.modeButton,
                mode === 'study' ? (isDark ? { borderWidth: 2, borderColor: COLORS.primary } : styles.buttonContained) : styles.buttonOutlined
              ]}
              onPress={() => startNewSession('study')}
              disabled={isRunning}
            >
              <Text style={[
                styles.buttonText,
                mode === 'study' ? (isDark ? { color: COLORS.primary } : styles.buttonTextContained) : styles.buttonTextOutlined
              ]}>
                Work
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[
                styles.modeButton,
                mode === 'break' ? (isDark ? { borderWidth: 2, borderColor: COLORS.accent } : styles.buttonContained) : styles.buttonOutlined
              ]}
              onPress={() => startNewSession('break')}
              disabled={isRunning}
            >
              <Text style={[
                styles.buttonText,
                mode === 'break' ? (isDark ? { color: COLORS.accent } : styles.buttonTextContained) : styles.buttonTextOutlined
              ]}>
                Break
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[
                styles.modeButton,
                mode === 'longBreak' ? (isDark ? { borderWidth: 2, borderColor: '#FF6B6B' } : styles.buttonContained) : styles.buttonOutlined
              ]}
              onPress={() => startNewSession('longBreak')}
              disabled={isRunning}
            >
              <Text style={[
                styles.buttonText,
                mode === 'longBreak' ? (isDark ? { color: '#FF6B6B' } : styles.buttonTextContained) : styles.buttonTextOutlined
              ]}>
                Long Break
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </Card.Content>
    </Card>
  );
}

/* Moved styles inside component
const styles = StyleSheet.create({
  timerCard: {
    borderRadius: 20,
    elevation: 4,
    backgroundColor: COLORS.surface,
    marginVertical: 8,
    marginHorizontal: 16,
  },
  content: {
    alignItems: 'center',
    paddingVertical: 24,
    paddingHorizontal: 20,
  },
  header: {
    alignItems: 'center',
    marginBottom: 20,
  },
  goalBanner: {
    backgroundColor: COLORS.accentYellow,
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    width: '100%',
  },
  goalBannerText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.strong,
    textAlign: 'center',
  },
  modeTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.strong,
    textAlign: 'center',
  },
  timerDisplay: {
    fontSize: 56,
    fontWeight: '700',
    color: COLORS.strong,
    marginVertical: 20,
    fontFamily: 'monospace',
    textAlign: 'center',
  },
  sessionInfo: {
    fontSize: 14,
    color: COLORS.muted,
    marginBottom: 20,
    textAlign: 'center',
  },
  techniqueSelector: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
    width: '100%',
  },
  techniqueButton: {
    flex: 1,
    borderRadius: 20,
    paddingVertical: 12,
    alignItems: 'center',
  },
  timeInputDialog: {
    backgroundColor: COLORS.background,
    borderRadius: 16,
    padding: 20,
    marginVertical: 16,
    borderWidth: 2,
    borderColor: COLORS.primary,
    elevation: 4,
    width: '100%',
  },
  dialogTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.strong,
    textAlign: 'center',
    marginBottom: 16,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.muted + '40',
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  customInput: {
    flex: 1,
    height: 48,
    fontSize: 18,
    color: COLORS.strong,
    textAlign: 'center',
    fontWeight: '600',
  },
  inputSuffix: {
    fontSize: 14,
    color: COLORS.muted,
    marginLeft: 8,
  },
  dialogButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  dialogButtonOutlined: {
    flex: 1,
    borderRadius: 20,
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  dialogButtonContained: {
    flex: 1,
    borderRadius: 20,
    paddingVertical: 12,
    alignItems: 'center',
  },
  instructionsCard: {
    backgroundColor: COLORS.primary + '15',
    borderRadius: 12,
    padding: 16,
    marginVertical: 12,
    width: '100%',
  },
  instructionsText: {
    fontSize: 13,
    color: COLORS.primary,
    textAlign: 'center',
    lineHeight: 18,
  },
  controls: {
    flexDirection: 'row',
    gap: 16,
    marginVertical: 20,
    width: '100%',
  },
  controlButton: {
    flex: 1,
    borderRadius: 24,
    paddingVertical: 16,
    alignItems: 'center',
  },
  controlButtonOutlined: {
    flex: 1,
    borderRadius: 24,
    paddingVertical: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  modeSelector: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 16,
    width: '100%',
  },
  modeButton: {
    flex: 1,
    borderRadius: 16,
    paddingVertical: 10,
    alignItems: 'center',
  },
  buttonContained: {
    backgroundColor: COLORS.primary,
  },
  buttonOutlined: {
    borderWidth: 1,
    borderColor: COLORS.primary,
    backgroundColor: 'transparent',
  },
  buttonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  buttonTextContained: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  buttonTextOutlined: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: '600',
  },
});

*/