import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

const TimerContext = createContext();

export const useTimer = () => {
  const context = useContext(TimerContext);
  if (!context) {
    throw new Error('useTimer must be used within a TimerProvider');
  }
  return context;
};

export const TimerProvider = ({ children }) => {
  const [timerState, setTimerState] = useState({
    isRunning: false,
    timeLeft: 0,
    mode: 'study',
    sessionActive: false,
    activeGoalId: null,
    technique: 'pomodoro',
    sessionCount: 0,
    startTime: null,
    assignmentId: null,
    courseId: null,
  });

  const intervalRef = useRef(null);

  // Global timer countdown effect - runs in background
  useEffect(() => {
    if (timerState.isRunning && timerState.timeLeft > 0) {
      intervalRef.current = setInterval(() => {
        setTimerState(prev => {
          if (prev.timeLeft <= 1) {
            // Timer completed
            return {
              ...prev,
              timeLeft: 0,
              isRunning: false,
            };
          }
          return {
            ...prev,
            timeLeft: prev.timeLeft - 1,
          };
        });
      }, 1000);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [timerState.isRunning, timerState.timeLeft]);

  const updateTimerState = useCallback((newState) => {
    console.log('Timer state update:', newState);
    setTimerState(prev => ({ ...prev, ...newState }));
  }, []);

  const startTimer = useCallback(() => {
    setTimerState(prev => ({ 
      ...prev, 
      isRunning: true, 
      sessionActive: true,
      startTime: prev.startTime || Date.now()
    }));
  }, []);

  const pauseTimer = useCallback(() => {
    setTimerState(prev => ({ ...prev, isRunning: false }));
  }, []);

  const resetTimer = useCallback(() => {
    setTimerState({
      isRunning: false,
      timeLeft: 0,
      mode: 'study',
      sessionActive: false,
      activeGoalId: null,
      technique: 'pomodoro',
      sessionCount: 0,
      startTime: null,
      assignmentId: null,
      courseId: null,
    });
  }, []);

  const contextValue = useMemo(() => ({
    timerState,
    updateTimerState,
    startTimer,
    pauseTimer,
    resetTimer
  }), [timerState, updateTimerState, startTimer, pauseTimer, resetTimer]);

  return (
    <TimerContext.Provider value={contextValue}>
      {children}
    </TimerContext.Provider>
  );
};