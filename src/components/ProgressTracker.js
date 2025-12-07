import { format, isToday, subDays } from 'date-fns';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Card, Chip, ProgressBar, Text, Title } from 'react-native-paper';
import { useColors } from '../hooks/useColors';
import { getAll, run } from '../navigation/db/sqlite';

export default function ProgressTracker({ userId }) {
  const COLORS = useColors();
  
  const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: COLORS.background },
    card: { margin: 16, marginBottom: 8, borderRadius: 16, elevation: 3, backgroundColor: COLORS.surface },
    cardTitle: { fontSize: 18, fontWeight: '700', color: COLORS.strong, marginBottom: 16 },
    streakContainer: { flexDirection: 'row', justifyContent: 'space-around' },
    streakItem: { alignItems: 'center' },
    streakNumber: { fontSize: 24, fontWeight: '700', color: COLORS.primary },
    streakLabel: { fontSize: 12, color: COLORS.muted, marginTop: 4 },
    goalText: { fontSize: 14, color: COLORS.muted, marginBottom: 8 },
    progressBar: { height: 8, borderRadius: 4, marginBottom: 16 },
    weeklyGrid: { flexDirection: 'row', justifyContent: 'space-between' },
    dayItem: { alignItems: 'center' },
    dayLabel: { fontSize: 12, color: COLORS.muted, marginBottom: 8 },
    dayCircle: { width: 36, height: 36, borderRadius: 18, backgroundColor: COLORS.surface, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: COLORS.divider },
    dayCircleActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
    dayMinutes: { fontSize: 10, color: COLORS.strong, fontWeight: '600' },
    achievementsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  });
  
  const [streakData, setStreakData] = useState({
    currentStreak: 0,
    longestStreak: 0,
    todayMinutes: 0,
    weeklyGoal: 300, // 5 hours per week
    weeklyProgress: 0
  });
  const [weeklyData, setWeeklyData] = useState([]);
  const [achievements, setAchievements] = useState([]);

  useEffect(() => {
    loadProgressData();
  }, []);

  const loadProgressData = async () => {
    try {
      await updateTodayStreak();
      await loadStreakStats();
      await loadWeeklyData();
      await loadAchievements();
    } catch (error) {
      console.warn('Error loading progress data:', error);
    }
  };

  const updateTodayStreak = async () => {
    const today = format(new Date(), 'yyyy-MM-dd');
    
    // Get today's study time
    const todayStudy = await getAll(
      `SELECT SUM(duration_minutes) as total FROM study_sessions 
       WHERE date(start_time/1000, 'unixepoch') = ?`,
      [today]
    );
    
    const todayMinutes = todayStudy[0]?.total || 0;
    
    // Update or insert today's streak record
    await run(
      `INSERT OR REPLACE INTO study_streaks (id, date, study_minutes, sessions_count, created_at)
       VALUES (?, ?, ?, ?, ?)`,
      [today, today, todayMinutes, 0, Date.now()]
    );
  };

  const loadStreakStats = async () => {
    try {
      // Get current streak
      const streakQuery = await getAll(
        `SELECT date, study_minutes FROM study_streaks 
         WHERE study_minutes > 0 
         ORDER BY date DESC`
      );

      let currentStreak = 0;
      let longestStreak = 0;
      let tempStreak = 0;
      
      const today = new Date();
      
      for (let i = 0; i < streakQuery.length; i++) {
        const streakDate = new Date(streakQuery[i].date);
        const expectedDate = subDays(today, i);
        
        if (format(streakDate, 'yyyy-MM-dd') === format(expectedDate, 'yyyy-MM-dd')) {
          tempStreak++;
          if (i === 0 || currentStreak === 0) {
            currentStreak = tempStreak;
          }
        } else {
          if (tempStreak > longestStreak) {
            longestStreak = tempStreak;
          }
          tempStreak = 0;
          break;
        }
      }
      
      if (tempStreak > longestStreak) {
        longestStreak = tempStreak;
      }

      // Get today's minutes
      const today_str = format(today, 'yyyy-MM-dd');
      const todayData = await getAll(
        `SELECT study_minutes FROM study_streaks WHERE date = ?`,
        [today_str]
      );
      
      const todayMinutes = todayData[0]?.study_minutes || 0;

      // Calculate weekly progress
      const weekStart = subDays(today, 6);
      const weeklyData = await getAll(
        `SELECT SUM(study_minutes) as total FROM study_streaks 
         WHERE date >= ? AND date <= ?`,
        [format(weekStart, 'yyyy-MM-dd'), today_str]
      );
      
      const weeklyMinutes = weeklyData[0]?.total || 0;
      const weeklyProgress = Math.min((weeklyMinutes / streakData.weeklyGoal) * 100, 100);

      setStreakData({
        currentStreak,
        longestStreak,
        todayMinutes,
        weeklyGoal: 300,
        weeklyProgress
      });
    } catch (error) {
      console.warn('Error loading streak stats:', error);
    }
  };

  const loadWeeklyData = async () => {
    try {
      const today = new Date();
      const weekData = [];
      
      for (let i = 6; i >= 0; i--) {
        const date = subDays(today, i);
        const dateStr = format(date, 'yyyy-MM-dd');
        
        const dayData = await getAll(
          `SELECT study_minutes FROM study_streaks WHERE date = ?`,
          [dateStr]
        );
        
        weekData.push({
          date: dateStr,
          day: format(date, 'EEE'),
          minutes: dayData[0]?.study_minutes || 0,
          isToday: isToday(date)
        });
      }
      
      setWeeklyData(weekData);
    } catch (error) {
      console.warn('Error loading weekly data:', error);
    }
  };

  const loadAchievements = async () => {
    const newAchievements = [];
    
    // Check for streak achievements
    if (streakData.currentStreak >= 7) {
      newAchievements.push({
        id: 'week_streak',
        title: 'Week Warrior',
        description: '7 day study streak!',
        icon: 'fire',
        color: COLORS.accentCoral
      });
    }
    
    if (streakData.currentStreak >= 30) {
      newAchievements.push({
        id: 'month_streak',
        title: 'Monthly Master',
        description: '30 day study streak!',
        icon: 'trophy',
        color: '#FFD700'
      });
    }
    
    // Check for daily goals
    if (streakData.todayMinutes >= 60) {
      newAchievements.push({
        id: 'daily_hour',
        title: 'Daily Dedication',
        description: 'Studied for 1+ hours today!',
        icon: 'clock',
        color: COLORS.primary
      });
    }
    
    setAchievements(newAchievements);
  };

  const getStreakEmoji = (streak) => {
    if (streak >= 30) return '🔥';
    if (streak >= 14) return '⚡';
    if (streak >= 7) return '💪';
    if (streak >= 3) return '🌟';
    return '📚';
  };

  return (
    <ScrollView style={styles.container}>
      {/* Streak Overview */}
      <Card style={styles.card}>
        <Card.Content>
          <Title style={styles.cardTitle}>Study Streak</Title>
          
          <View style={styles.streakContainer}>
            <View style={styles.streakItem}>
              <Text style={styles.streakNumber}>
                {streakData.currentStreak} {getStreakEmoji(streakData.currentStreak)}
              </Text>
              <Text style={styles.streakLabel}>Current Streak</Text>
            </View>
            
            <View style={styles.streakItem}>
              <Text style={styles.streakNumber}>{streakData.longestStreak}</Text>
              <Text style={styles.streakLabel}>Longest Streak</Text>
            </View>
            
            <View style={styles.streakItem}>
              <Text style={styles.streakNumber}>{Math.round(streakData.todayMinutes)}m</Text>
              <Text style={styles.streakLabel}>Today</Text>
            </View>
          </View>
        </Card.Content>
      </Card>

      {/* Weekly Progress */}
      <Card style={styles.card}>
        <Card.Content>
          <Title style={styles.cardTitle}>Weekly Goal</Title>
          <Text style={styles.goalText}>
            {Math.round(streakData.weeklyProgress)}% of {Math.round(streakData.weeklyGoal / 60)}h goal
          </Text>
          
          <ProgressBar 
            progress={streakData.weeklyProgress / 100} 
            color={COLORS.primary}
            style={styles.progressBar}
          />
          
          <View style={styles.weeklyGrid}>
            {weeklyData.map((day) => (
              <View key={day.date} style={styles.dayItem}>
                <Text style={styles.dayLabel}>{day.day}</Text>
                <View style={[
                  styles.dayCircle,
                  { 
                    backgroundColor: day.minutes > 0 ? COLORS.primary : COLORS.muted + '30',
                    borderColor: day.isToday ? COLORS.accent : 'transparent',
                    borderWidth: day.isToday ? 2 : 0
                  }
                ]}>
                  <Text style={[
                    styles.dayMinutes,
                    { color: day.minutes > 0 ? '#fff' : COLORS.muted }
                  ]}>
                    {day.minutes > 0 ? Math.round(day.minutes) : '0'}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </Card.Content>
      </Card>

      {/* Achievements */}
      {achievements.length > 0 && (
        <Card style={styles.card}>
          <Card.Content>
            <Title style={styles.cardTitle}>Recent Achievements</Title>
            <View style={styles.achievementsContainer}>
              {achievements.map((achievement) => (
                <Chip
                  key={achievement.id}
                  icon={achievement.icon}
                  style={[styles.achievementChip, { backgroundColor: achievement.color + '20' }]}
                  textStyle={{ color: achievement.color }}
                >
                  {achievement.title}
                </Chip>
              ))}
            </View>
          </Card.Content>
        </Card>
      )}
    </ScrollView>
  );
}

/* Moved styles inside component
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  card: {
    margin: 16,
    marginBottom: 8,
    borderRadius: 16,
    elevation: 3,
    backgroundColor: COLORS.surface,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.strong,
    marginBottom: 16,
  },
  streakContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  streakItem: {
    alignItems: 'center',
  },
  streakNumber: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.primary,
  },
  streakLabel: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 4,
  },
  goalText: {
    fontSize: 14,
    color: COLORS.muted,
    marginBottom: 8,
  },
  progressBar: {
    height: 8,
    borderRadius: 4,
    marginBottom: 16,
  },
  weeklyGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  dayItem: {
    alignItems: 'center',
  },
  dayLabel: {
    fontSize: 12,
    color: COLORS.muted,
    marginBottom: 8,
  },
  dayCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dayMinutes: {
    fontSize: 10,
    fontWeight: '600',
  },
  achievementsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  achievementChip: {
    marginBottom: 8,
  },
});

*/