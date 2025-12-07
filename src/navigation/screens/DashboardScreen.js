import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { ActivityIndicator, Button, Card, ProgressBar, Text } from 'react-native-paper';
import { useCurrentUser } from '../../context/UserContext';
import { useColors } from '../../hooks/useColors';
import { formatCount } from '../../utils/formatters';
import { fetchCoursesWithStats, fetchDashboardStats } from '../db/queries';



// Safe victory-native import with fallback
let VictoryBar, VictoryPie, VictoryChart;
try {
  const victory = require('victory-native');
  // victory-native may export as default or named exports
  VictoryBar = victory.VictoryBar || victory.default?.VictoryBar;
  VictoryPie = victory.VictoryPie || victory.default?.VictoryPie;
  VictoryChart = victory.VictoryChart || victory.default?.VictoryChart;
} catch (e) {
  // victory-native not available, will use fallback UI
  VictoryBar = null;
  VictoryPie = null;
  VictoryChart = null;
}

export default function DashboardScreen({ navigation }) {
  const COLORS = useColors();

  const styles = StyleSheet.create({
    container: {
      padding: 16,
      paddingBottom: 40,
      gap: 16,
    },
    center: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },
    pageTitle: {
      color: COLORS.strong,
      marginTop: 8,
    },
    subtitle: {
      color: COLORS.muted,
      marginBottom: 8,
    },
    cardsRow: {
      flexDirection: 'row',
      gap: 12,
    },
    summaryCard: {
      flex: 1,
      borderRadius: 18,
      elevation: 3,
      backgroundColor: COLORS.surface,
      minHeight: 80,
    },
    cardContent: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 16,
      paddingHorizontal: 8,
    },
    cardValue: {
      color: COLORS.primary,
      fontWeight: '700',
      textAlign: 'center',
      lineHeight: 32,
    },
    cardLabel: {
      color: COLORS.muted,
      marginTop: 4,
      textAlign: 'center',
      fontSize: 12,
    },
    chartCard: {
      borderRadius: 20,
      elevation: 3,
      backgroundColor: COLORS.surface,
    },
    chartTitle: {
      color: COLORS.strong,
      marginBottom: 16,
    },
    chartContainer: {
      alignItems: 'center',
      justifyContent: 'center',
      marginVertical: 8,
    },
    courseBarItem: {
      marginBottom: 16,
    },
    courseBarHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 8,
    },
    courseBarLabel: {
      color: COLORS.strong,
      flex: 1,
      textAlign: 'left',
    },
    courseBarValue: {
      color: COLORS.muted,
      textAlign: 'right',
      fontWeight: '600',
      minWidth: 40,
    },
    courseBar: {
      borderRadius: 8,
      height: 8,
      backgroundColor: '#E3E0F8',
    },
    emptyText: {
      color: COLORS.muted,
      textAlign: 'center',
      paddingVertical: 16,
    },
    footerButtons: {
      flexDirection: 'row',
      gap: 12,
      marginTop: 8,
    },
    actionButton: {
      flex: 1,
      borderRadius: 999,
    },
  });
  
  const [loading, setLoading] = useState(true);
  const [dashboardStats, setDashboardStats] = useState(null);
  const [courses, setCourses] = useState([]);
  const currentUser = useCurrentUser();

  const loadMetrics = async () => {
    setLoading(true);
    try {
      const userId = currentUser?.uid;
      const [stats, coursesData] = await Promise.all([
        fetchDashboardStats(userId),
        fetchCoursesWithStats(userId),
      ]);
      setDashboardStats(stats);
      setCourses(coursesData || []);
    } catch (err) {
      console.warn('Dashboard load error', err);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      if (currentUser) {
        loadMetrics();
      }
    }, [currentUser])
  );

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: COLORS.background }]}>
        <ActivityIndicator size="large" accessibilityLabel="Loading dashboard" />
      </View>
    );
  }

  if (!dashboardStats) {
    return (
      <View style={[styles.center, { backgroundColor: COLORS.background }]}>
        <Text>Unable to load dashboard data</Text>
      </View>
    );
  }

  const totalStudyHours = Math.round((dashboardStats.total_study_time_minutes / 60) * 10) / 10;

  // Render chart component with fallback
  const renderStudyHoursChart = () => {
    if (courses.length === 0) {
      return (
        <Text variant="bodyMedium" style={styles.emptyText}>
          No courses yet. Add courses to see study hours.
        </Text>
      );
    }

    if (VictoryChart && VictoryBar) {
      // Use victory-native chart
      const chartData = courses.map((course) => ({
        x: course.title.length > 10 ? course.title.substring(0, 10) + '...' : course.title,
        y: Math.round((course.study_time_minutes || 0) / 60 * 10) / 10,
      }));

      return (
        <View style={styles.chartContainer}>
          <VictoryChart width={300} height={200}>
            <VictoryBar
              data={chartData}
              style={{ data: { fill: COLORS.primary } }}
              labels={({ datum }) => `${datum.y}h`}
            />
          </VictoryChart>
        </View>
      );
    } else {
      // Fallback: use ProgressBar list
      const maxHours = Math.max(
        ...courses.map((c) => Math.round((c.study_time_minutes || 0) / 60 * 10) / 10),
        1
      );
      return courses.map((course) => {
        const studyHours = Math.round((course.study_time_minutes || 0) / 60 * 10) / 10;
        return (
          <View key={course.id} style={styles.courseBarItem}>
            <View style={styles.courseBarHeader}>
              <Text variant="bodyMedium" style={styles.courseBarLabel}>
                {course.title}
              </Text>
              <Text variant="bodySmall" style={styles.courseBarValue}>
                {studyHours}h
              </Text>
            </View>
            <ProgressBar
              progress={maxHours > 0 ? studyHours / maxHours : 0}
              color={COLORS.primary}
              style={styles.courseBar}
            />
          </View>
        );
      });
    }
  };

  const renderCompletionChart = () => {
    if (courses.length === 0) {
      return (
        <Text variant="bodyMedium" style={styles.emptyText}>
          No courses yet. Add courses to see completion rates.
        </Text>
      );
    }

    if (VictoryChart && VictoryPie) {
      // Use victory-native pie chart
      const chartData = courses
        .filter((c) => c.total_assignments > 0)
        .map((course) => {
          const completion =
            course.total_assignments > 0
              ? Math.round((course.completed_assignments / course.total_assignments) * 100)
              : 0;
          return {
            x: course.title.length > 10 ? course.title.substring(0, 10) + '...' : course.title,
            y: completion,
          };
        });

      if (chartData.length === 0) {
        return (
          <Text variant="bodyMedium" style={styles.emptyText}>
            No assignments yet. Add assignments to see completion rates.
          </Text>
        );
      }

      return (
        <View style={styles.chartContainer}>
          <VictoryChart width={300} height={200}>
            <VictoryPie
              data={chartData}
              colorScale={[COLORS.primary, COLORS.accent, COLORS.accentCoral, COLORS.primaryDark]}
              labels={({ datum }) => `${datum.x}: ${datum.y}%`}
            />
          </VictoryChart>
        </View>
      );
    } else {
      // Fallback: use ProgressBar list
      return courses.map((course) => {
        const completion =
          course.total_assignments && course.total_assignments > 0
            ? Math.round((course.completed_assignments / course.total_assignments) * 100)
            : 0;
        return (
          <View key={course.id} style={styles.courseBarItem}>
            <View style={styles.courseBarHeader}>
              <Text variant="bodyMedium" style={styles.courseBarLabel}>
                {course.title}
              </Text>
              <Text variant="bodySmall" style={styles.courseBarValue}>
                {completion}%
              </Text>
            </View>
            <ProgressBar
              progress={completion / 100}
              color={COLORS.accent}
              style={styles.courseBar}
            />
          </View>
        );
      });
    }
  };

  return (
    <ScrollView
      contentContainerStyle={[styles.container, { backgroundColor: COLORS.background }]}
      accessibilityLabel="Dashboard scroll"
    >
      <Text variant="titleLarge" style={styles.pageTitle}>
        Dashboard
      </Text>
      <Text variant="bodyMedium" style={styles.subtitle}>
        Track your progress and study insights
      </Text>

      {/* Summary Cards with zero-padding */}
      <View style={styles.cardsRow} accessibilityLabel="Summary cards">
        <Card mode="elevated" style={styles.summaryCard} accessibilityLabel="Total courses card">
          <Card.Content style={styles.cardContent}>
            <Text variant="headlineMedium" style={styles.cardValue}>
              {formatCount(dashboardStats.total_courses)}
            </Text>
            <Text variant="bodySmall" style={styles.cardLabel}>
              Courses
            </Text>
          </Card.Content>
        </Card>

        <Card mode="elevated" style={styles.summaryCard} accessibilityLabel="Total assignments card">
          <Card.Content style={styles.cardContent}>
            <Text variant="headlineMedium" style={styles.cardValue}>
              {formatCount(dashboardStats.total_assignments)}
            </Text>
            <Text variant="bodySmall" style={styles.cardLabel}>
              Assignments
            </Text>
          </Card.Content>
        </Card>

        <Card mode="elevated" style={styles.summaryCard} accessibilityLabel="Total study hours card">
          <Card.Content style={styles.cardContent}>
            <Text variant="headlineMedium" style={styles.cardValue}>
              {totalStudyHours.toFixed(1)}h
            </Text>
            <Text variant="bodySmall" style={styles.cardLabel}>
              Study Hours
            </Text>
          </Card.Content>
        </Card>
      </View>

      {/* Study Hours per Course */}
      <Card
        mode="elevated"
        style={styles.chartCard}
        accessibilityLabel="Study hours per course chart"
      >
        <Card.Content>
          <Text variant="titleMedium" style={styles.chartTitle}>
            Study hours per course
          </Text>
          {renderStudyHoursChart()}
        </Card.Content>
      </Card>

      {/* Completion Rate by Course */}
      <Card
        mode="elevated"
        style={styles.chartCard}
        accessibilityLabel="Completion by course chart"
      >
        <Card.Content>
          <Text variant="titleMedium" style={styles.chartTitle}>
            Completion rate by course
          </Text>
          {renderCompletionChart()}
        </Card.Content>
      </Card>



      <View style={styles.footerButtons}>
        <Button
          mode="contained"
          onPress={() => navigation.navigate('Courses')}
          style={styles.actionButton}
          labelStyle={{ fontWeight: '600' }}
          accessibilityLabel="Open courses from dashboard"
        >
          View Courses
        </Button>
        <Button
          mode="outlined"
          onPress={() => navigation.navigate('Assignments')}
          style={styles.actionButton}
          accessibilityLabel="Open assignments from dashboard"
        >
          View Assignments
        </Button>
      </View>
    </ScrollView>
  );
}




