// Admin Dashboard Screen with Analytics
import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Card, ProgressBar, Text, Title } from 'react-native-paper';
import { useTheme } from '../../context/ThemeContext';
import { useColors } from '../../hooks/useColors';
import {
    fetchAdminDashboardStats,
    fetchCompletionChartData,
    fetchCourseCompletionSummary,
    fetchWeeklyCompletionTrend,
} from '../db/queries';
import { getAll } from '../db/sqlite';

export default function AdminDashboardScreen({ navigation }) {
  const COLORS = useColors();
  const { isDark } = useTheme();
  
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [kpis, setKpis] = useState({
    totalStudents: 0,
    activeStudents: 0,
    totalCourses: 0,
    totalAssignments: 0,
    avgCourseCompletion: 0,
    overdueAssignments: 0,
  });
  const [courseStats, setCourseStats] = useState([]);
  const [chartData, setChartData] = useState({
    completionData: [],
    trendData: [],
  });

  useEffect(() => {
    loadDashboardData();
  }, []);

  // Auto-refresh when screen comes into focus (after adding course/assignment)
  useFocusEffect(
    useCallback(() => {
      loadDashboardData();
    }, [])
  );

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      
      // Load all data in parallel
      const [kpiData, courseSummary, chartCompletion, weeklyTrend, coursesCount, assignmentsCount] = await Promise.all([
        fetchAdminDashboardStats(),
        fetchCourseCompletionSummary(),
        fetchCompletionChartData(),
        fetchWeeklyCompletionTrend(),
        getAll('SELECT COUNT(*) as count FROM courses'),
        getAll('SELECT COUNT(*) as count FROM assignments'),
      ]);
      
      setKpis({
        totalStudents: kpiData.total_students || 0,
        activeStudents: kpiData.active_students || 0,
        totalCourses: coursesCount[0]?.count || 0,
        totalAssignments: assignmentsCount[0]?.count || 0,
        avgCourseCompletion: kpiData.avg_course_completion || 0,
        overdueAssignments: kpiData.overdue_assignments || 0,
      });
      
      setCourseStats(courseSummary || []);
      
      setChartData({
        completionData: (chartCompletion || []).map(course => ({
          course: course.title.substring(0, 10),
          completed: course.completed_chapters || 0,
          pending: course.pending_chapters || 0,
        })),
        trendData: weeklyTrend || [],
      });
      
    } catch (error) {
      console.error('Error loading admin dashboard:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadDashboardData();
  }, []);
  
  const handleCoursePress = (courseId) => {
    navigation.navigate('CourseDetail', { courseId });
  };

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: COLORS.background,
    },
    scroll: {
      padding: 16,
    },
    kpiRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 12,
      marginBottom: 16,
    },
    kpiCard: {
      flex: 1,
      minWidth: '45%',
      padding: 16,
      borderRadius: 12,
      backgroundColor: COLORS.surface,
      elevation: 2,
    },
    kpiValue: {
      fontSize: 32,
      fontWeight: 'bold',
      color: COLORS.primary,
      marginBottom: 4,
    },
    kpiLabel: {
      fontSize: 14,
      color: COLORS.muted,
    },
    sectionTitle: {
      fontSize: 20,
      fontWeight: 'bold',
      color: COLORS.strong,
      marginTop: 8,
      marginBottom: 12,
    },
    courseCard: {
      marginBottom: 12,
      borderRadius: 12,
      backgroundColor: COLORS.surface,
      elevation: 2,
    },
    courseHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 8,
    },
    courseTitle: {
      fontSize: 16,
      fontWeight: '600',
      color: COLORS.strong,
    },
    courseCode: {
      fontSize: 14,
      color: COLORS.muted,
    },
    statsRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: 8,
      marginBottom: 4,
    },
    statText: {
      fontSize: 14,
      color: COLORS.muted,
    },
    completionText: {
      fontSize: 16,
      fontWeight: 'bold',
      color: COLORS.primary,
    },
    chartCard: {
      padding: 16,
      borderRadius: 12,
      backgroundColor: COLORS.surface,
      elevation: 2,
      marginBottom: 16,
    },
    chartTitle: {
      fontSize: 18,
      fontWeight: 'bold',
      color: COLORS.strong,
      marginBottom: 12,
    },
  });

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={{ color: COLORS.strong }}>Loading dashboard...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scroll}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[COLORS.primary]} />
      }
    >
      {/* KPIs */}
      <Title style={styles.sectionTitle}>Key Metrics</Title>
      <View style={styles.kpiRow}>
        <Card style={styles.kpiCard}>
          <Card.Content>
            <Text style={styles.kpiValue}>{kpis.totalStudents}</Text>
            <Text style={styles.kpiLabel}>Total Students</Text>
          </Card.Content>
        </Card>
        
        <Card style={styles.kpiCard}>
          <Card.Content>
            <Text style={[styles.kpiValue, { color: COLORS.accentGreen }]}>
              {kpis.activeStudents}
            </Text>
            <Text style={styles.kpiLabel}>Active (7d)</Text>
          </Card.Content>
        </Card>
        
        <Card style={styles.kpiCard}>
          <Card.Content>
            <Text style={styles.kpiValue}>{kpis.totalCourses}</Text>
            <Text style={styles.kpiLabel}>Total Courses</Text>
          </Card.Content>
        </Card>
        
        <Card style={styles.kpiCard}>
          <Card.Content>
            <Text style={styles.kpiValue}>{kpis.totalAssignments}</Text>
            <Text style={styles.kpiLabel}>Total Assignments</Text>
          </Card.Content>
        </Card>
        
        <Card style={styles.kpiCard}>
          <Card.Content>
            <Text style={styles.kpiValue}>{kpis.avgCourseCompletion}%</Text>
            <Text style={styles.kpiLabel}>Avg Completion</Text>
          </Card.Content>
        </Card>
        
        <Card style={styles.kpiCard}>
          <Card.Content>
            <Text style={[styles.kpiValue, { color: COLORS.accentCoral }]}>
              {kpis.overdueAssignments}
            </Text>
            <Text style={styles.kpiLabel}>Overdue</Text>
          </Card.Content>
        </Card>
      </View>

      {/* Charts removed - Victory Native causing issues */}

      {/* Course List with Progress */}
      <Title style={styles.sectionTitle}>Course Completion Summary</Title>
      {courseStats.map((course) => (
        <TouchableOpacity
          key={course.id}
          onPress={() => handleCoursePress(course.id)}
          activeOpacity={0.7}
        >
          <Card style={styles.courseCard}>
            <Card.Content>
              <View style={styles.courseHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.courseTitle}>{course.title}</Text>
                  {course.code && <Text style={styles.courseCode}>{course.code}</Text>}
                </View>
                <Text style={styles.completionText}>{course.completion_percentage}%</Text>
              </View>
              
              <ProgressBar
                progress={course.completion_percentage / 100}
                color={
                  course.completion_percentage >= 75
                    ? COLORS.accentGreen
                    : course.completion_percentage >= 50
                    ? COLORS.primary
                    : COLORS.accentOrange
                }
                style={{ height: 8, borderRadius: 4, marginBottom: 8 }}
              />
              
              <View style={styles.statsRow}>
                <Text style={styles.statText}>
                  ✅ {course.completed_chapters || 0} Completed
                </Text>
                <Text style={styles.statText}>
                  ⏳ {course.pending_chapters || 0} Pending
                </Text>
                <Text style={styles.statText}>
                  📚 {course.total_chapters || 0} Total
                </Text>
              </View>
            </Card.Content>
          </Card>
        </TouchableOpacity>
      ))}

      {courseStats.length === 0 && (
        <Card style={styles.courseCard}>
          <Card.Content>
            <Text style={{ color: COLORS.muted, textAlign: 'center' }}>
              No courses available. Add courses and chapters to see statistics.
            </Text>
          </Card.Content>
        </Card>
      )}
    </ScrollView>
  );
}
