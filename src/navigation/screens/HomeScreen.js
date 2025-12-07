import { format } from 'date-fns';
import React, { useEffect, useState } from 'react';
import { Alert, Modal, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import {
    Appbar,
    Avatar,
    Button,
    Card,
    IconButton,
    Text,
    Title,
    useTheme
} from 'react-native-paper';
import { useTheme as useAppTheme } from '../../context/ThemeContext';
import { useCurrentUser } from '../../context/UserContext';
import { useColors } from '../../hooks/useColors';
import { signOutUser } from '../../utils/firebaseAuth';
import { formatCount } from '../../utils/formatters';
import { fetchCoursesWithStats } from '../db/queries';
import { getAll } from '../db/sqlite';

// Updated Home screen with lighter hero, overflow menu, and Reminders tile

const defaultMakeCardStyle = (bg = '#FFFFFF') => ({
  backgroundColor: bg,
  borderRadius: 16,
  elevation: 3,
  shadowColor: '#000',
  shadowOpacity: 0.06,
  shadowRadius: 6,
  shadowOffset: { width: 0, height: 2 },
});

export default function HomeScreen({ navigation }) {
  const COLORS = useColors();
  const { isDark } = useAppTheme();

  const styles = StyleSheet.create({
    container: { flex: 1 },
    scroll: { padding: 16, paddingBottom: 40 },
    heroCard: { borderRadius: 16, padding: 8, marginBottom: 12 },
    heroTagline: { fontSize: 22, fontWeight: '700', color: COLORS.strong },
    heroSubtitle: { fontSize: 14, color: COLORS.muted, marginBottom: 12 },
    heroStatsRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 },
    heroStat: { alignItems: 'center', flex: 1 },
    statNumber: { fontSize: 18, fontWeight: '700', color: COLORS.strong },
    statLabel: { fontSize: 12, color: COLORS.muted },
    heroButton: { marginTop: 12, borderRadius: 24 },
    tilesRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
    tile: { 
      width: '48%', 
      borderRadius: 12, 
      backgroundColor: COLORS.card, 
      elevation: 3
    },
    tileContent: { alignItems: 'flex-start' },
    tileTitle: { marginTop: 8, fontWeight: '700', fontSize: 16, color: COLORS.strong },
    tileSubtitle: { fontSize: 12, color: COLORS.muted },
    // Smaller reminders card moved slightly up so spacing feels balanced
    announceCard: { borderRadius: 12, padding: 10, marginTop: 6, minHeight: 48, marginBottom: 18 },
    announceTitle: { fontSize: 16, fontWeight: '700', color: COLORS.strong },
    announceText: { fontSize: 13, color: COLORS.muted, marginTop: 6 },
    reminderItem: { marginTop: 8, marginBottom: 4 },
    reminderTitle: { fontSize: 14, fontWeight: '600', color: COLORS.strong },
    reminderDate: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
    announceRow: { marginTop: 8, flexDirection: 'row', justifyContent: 'flex-end' },
    summaryCard: { borderRadius: 12, marginBottom: 12, elevation: 1 },
    summaryContent: { flexDirection: 'column' },
    summaryText: { fontSize: 14, fontWeight: '600', color: COLORS.strong, marginBottom: 8 },
    quickActionsRow: { flexDirection: 'row', justifyContent: 'space-between' },
    quickAction: { flex: 1, marginHorizontal: 4, borderRadius: 12 },
    quickActionContent: { height: 40 },
    menuButton: {
      minWidth: 48,
      minHeight: 48,
      justifyContent: 'center',
      alignItems: 'center',
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      justifyContent: 'flex-start',
      alignItems: 'flex-end',
      paddingTop: 60, // Space for status bar and header
      paddingRight: 16,
    },
    menuContainer: {
      backgroundColor: COLORS.surface,
      borderRadius: 8,
      elevation: 8,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.25,
      shadowRadius: 4,
      minWidth: 150,
    },
    menuItemButton: {
      paddingVertical: 16,
      paddingHorizontal: 20,
      minHeight: 48,
      justifyContent: 'center',
    },
    menuItemText: {
      fontSize: 16,
      color: COLORS.strong,
    },
    logoutText: {
      color: COLORS.accentCoral || '#FF4444',
    },
    menuDivider: {
      height: 1,
      backgroundColor: COLORS.divider || '#E0E0E0',
      marginVertical: 4,
    },
  });
  const paperTheme = useTheme();
  
  const [courses, setCourses] = useState([]);
  const [assignmentsCount, setAssignmentsCount] = useState(0);
  const [menuVisible, setMenuVisible] = useState(false);
  const [reminders, setReminders] = useState([]);
  const currentUser = useCurrentUser();

  const makeCardStyle = (bg) => {
    try {
      const themeModule = require('../../theme');
      if (themeModule && typeof themeModule.makeCardStyle === 'function') {
        return themeModule.makeCardStyle(bg);
      }
    } catch (_) {
      // ignore
    }
    return defaultMakeCardStyle(bg);
  };

  useEffect(() => {
    if (currentUser) {
      loadSummary();
      loadReminders();
    }
  }, [currentUser]);

  // Refresh data when screen comes into focus
  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      if (currentUser) {
        loadSummary();
        loadReminders();
      }
    });
    return unsubscribe;
  }, [navigation, currentUser]);

  async function loadSummary() {
    try {
      const userId = currentUser?.uid;
      const cs = await fetchCoursesWithStats(userId);
      setCourses(cs || []);
      const rows = await getAll('SELECT COUNT(*) AS cnt FROM assignments;');
      setAssignmentsCount(rows?.[0]?.cnt ?? 0);
    } catch (err) {
      console.warn('HomeScreen loadSummary error', err);
    }
  }

  async function loadReminders() {
    try {
      const now = Date.now();
      const futureDate = now + 7 * 24 * 60 * 60 * 1000; // 7 days ahead
      const userId = currentUser?.uid;
      
      // Load from reminders table, show only 2 most recent
      const reminderRows = await getAll(
        `SELECT * FROM reminders 
         WHERE due_date IS NOT NULL 
         AND due_date >= ? 
         AND due_date <= ? 
         ORDER BY due_date ASC 
         LIMIT 2;`,
        [now, futureDate]
      );
      
      // Also load upcoming incomplete assignments (limit to 2)
      let assignmentRows = [];
      if (userId) {
        assignmentRows = await getAll(
          `SELECT a.*, COALESCE(uap.completed, a.completed) AS completed
           FROM assignments a
           LEFT JOIN user_assignment_progress uap ON a.id = uap.assignment_id AND uap.user_id = ?
           WHERE a.due_date IS NOT NULL 
           AND a.due_date >= ? 
           AND a.due_date <= ? 
           AND COALESCE(uap.completed, a.completed) = 0
           ORDER BY a.due_date ASC 
           LIMIT 2;`,
          [userId, now, futureDate]
        );
      } else {
        assignmentRows = await getAll(
          `SELECT * FROM assignments 
           WHERE due_date IS NOT NULL 
           AND due_date >= ? 
           AND due_date <= ? 
           AND completed = 0
           ORDER BY due_date ASC 
           LIMIT 2;`,
          [now, futureDate]
        );
      }
      
      // Combine reminders and assignments, sort by due date, limit to 2
      const combined = [
        ...(reminderRows || []),
        ...(assignmentRows || [])
      ].sort((a, b) => (a.due_date || 0) - (b.due_date || 0)).slice(0, 2);
      
      setReminders(combined);
    } catch (err) {
      console.warn('HomeScreen loadReminders error', err);
      setReminders([]);
    }
  }

  function openMenu() {
    console.log('Opening menu, current state:', menuVisible);
    setMenuVisible(true);
  }

  function closeMenu() {
    console.log('Closing menu, current state:', menuVisible);
    setMenuVisible(false);
  }

  async function handleLogout() {
    console.log('Logout menu item pressed');
    closeMenu();
    
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          try {
            await signOutUser();
            // Firebase onAuthStateChanged will automatically handle navigation
          } catch (err) {
            console.warn('Error during logout', err);
            Alert.alert('Error', 'Failed to logout. Please try again.');
          }
        },
      },
    ]);
  }

  function handleMenuProfile() {
    console.log('Profile menu item pressed');
    closeMenu();
    setTimeout(() => navigation.navigate('Profile'), 100);
  }

  function handleMenuSettings() {
    console.log('Settings menu item pressed');
    closeMenu();
    setTimeout(() => navigation.navigate('Settings'), 100);
  }

  const courseCompletion = (course) => {
    if (course?.total_assignments != null && course?.completed_assignments != null) {
      const total = course.total_assignments || 0;
      if (total === 0) return 0;
      return Math.round((course.completed_assignments / total) * 100);
    }
    return 0;
  };

  const avgCompletionPct =
    courses.length > 0
      ? Math.round(
          courses.reduce((acc, c) => acc + (courseCompletion(c) || 0), 0) / Math.max(1, courses.length)
        )
      : 0;

  // Set hero card background to white
  const heroBg = COLORS.surface;
  // Browse button uses green/teal primary color
  const browseColor = COLORS.primary;

  return (
    <View style={[styles.container, { backgroundColor: COLORS.background }]}> 
      <Appbar.Header style={{ backgroundColor: isDark ? COLORS.background : COLORS.primary }} accessibilityLabel="App top bar">
        <Appbar.Content title="LearnTrack Pro" titleStyle={{ color: isDark ? COLORS.strong : '#fff', fontWeight: '700' }} />
        <IconButton
          icon="dots-vertical"
          iconColor={isDark ? COLORS.strong : '#fff'}
          size={24}
          onPress={openMenu}
          style={styles.menuButton}
          accessibilityLabel="Open overflow menu"
        />

        <Modal
          key={`menu-${menuVisible}`}
          visible={menuVisible}
          transparent={true}
          animationType="fade"
          onRequestClose={closeMenu}
        >
          <TouchableOpacity 
            style={styles.modalOverlay} 
            activeOpacity={1} 
            onPress={closeMenu}
          >
            <View style={styles.menuContainer}>
              <TouchableOpacity 
                style={styles.menuItemButton}
                onPress={handleMenuProfile}
                activeOpacity={0.7}
              >
                <Text style={styles.menuItemText}>Profile</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={styles.menuItemButton}
                onPress={handleMenuSettings}
                activeOpacity={0.7}
              >
                <Text style={styles.menuItemText}>Settings</Text>
              </TouchableOpacity>
              
              <View style={styles.menuDivider} />
              
              <TouchableOpacity 
                style={styles.menuItemButton}
                onPress={handleLogout}
                activeOpacity={0.7}
              >
                <Text style={[styles.menuItemText, styles.logoutText]}>Logout</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </Modal>
      </Appbar.Header>

      <ScrollView contentContainerStyle={styles.scroll} accessibilityLabel="Home scroll area">
        <Card style={[styles.heroCard, makeCardStyle(heroBg)]} accessibilityLabel="Hero summary card">
          <Card.Content>
            <Title style={styles.heroTagline}>Plan. Study. Track.</Title>

            <View style={styles.heroStatsRow}>
              <View style={styles.heroStat}>
                <Text style={styles.statNumber}>{formatCount(courses.length)}</Text>
                <Text style={styles.statLabel}>Courses</Text>
              </View>
              <View style={styles.heroStat}>
                <Text style={styles.statNumber}>{formatCount(assignmentsCount)}</Text>
                <Text style={styles.statLabel}>Assignments</Text>
              </View>
              <View style={styles.heroStat}>
                <Text style={styles.statNumber}>{formatCount(avgCompletionPct)}%</Text>
                <Text style={styles.statLabel}>Avg Completion</Text>
              </View>
            </View>

            <Button
              mode={isDark ? "outlined" : "contained"}
              style={[styles.heroButton, isDark ? { borderColor: COLORS.primary } : { backgroundColor: browseColor }]}
              labelStyle={{ color: isDark ? COLORS.primary : COLORS.strong, fontWeight: '700' }}
              onPress={() => navigation.navigate('Courses')}
              accessibilityLabel="Browse Courses"
            >
              Browse Courses
            </Button>
          </Card.Content>
        </Card>

        {/* Reminders card placed after hero */}
        <Card style={[styles.announceCard, makeCardStyle(COLORS.surface)]} accessibilityLabel="Upcoming Reminders">
          <Card.Content>
            <Title style={styles.announceTitle}>Upcoming Reminders</Title>
            {reminders.length > 0 ? (
              <>
                {reminders.map((reminder) => (
                  <View key={reminder.id} style={styles.reminderItem}>
                    <Text style={styles.reminderTitle}>{reminder.title}</Text>
                    <Text style={styles.reminderDate}>
                      {format(new Date(reminder.due_date), 'MMM d, yyyy • h:mm a')}
                    </Text>
                  </View>
                ))}
                <View style={styles.announceRow}>
                  <Button
                    mode="text"
                    onPress={() => navigation.navigate('Reminders')}
                    accessibilityLabel="View all reminders"
                    labelStyle={{ color: COLORS.strong }}
                  >
                    View all
                  </Button>
                </View>
              </>
            ) : (
              <Text style={styles.announceText}>
                No upcoming reminders. You're all caught up!
              </Text>
            )}
          </Card.Content>
        </Card>

        <View style={styles.tilesRow} accessibilityLabel="Navigation tiles">
          <Card style={styles.tile} onPress={() => navigation.navigate('Assignments')} accessibilityLabel="Go to Assignments">
            <Card.Content style={styles.tileContent}>
              <Avatar.Icon size={48} icon="clipboard-list" style={{ backgroundColor: isDark ? 'transparent' : '#fff' }} color={COLORS.primary} accessibilityLabel="Assignments icon" />
              <Text style={styles.tileTitle}>Assignments</Text>
            </Card.Content>
          </Card>

          <Card style={styles.tile} onPress={() => navigation.navigate('Study')} accessibilityLabel="Go to Study Hub">
            <Card.Content style={styles.tileContent}>
              <Avatar.Icon size={48} icon="timer" style={{ backgroundColor: isDark ? 'transparent' : '#fff' }} color={COLORS.primary} accessibilityLabel="Study Hub icon" />
              <Text style={styles.tileTitle}>Study Hub</Text>
            </Card.Content>
          </Card>
        </View>

        <View style={styles.tilesRow}>
          <Card style={styles.tile} onPress={() => navigation.navigate('Dashboard')} accessibilityLabel="Go to Dashboard">
            <Card.Content style={styles.tileContent}>
              <Avatar.Icon size={48} icon="chart-bar" style={{ backgroundColor: isDark ? 'transparent' : '#fff' }} color={COLORS.primary} accessibilityLabel="Dashboard icon" />
              <Text style={styles.tileTitle}>Dashboard</Text>
            </Card.Content>
          </Card>

          <Card style={styles.tile} onPress={() => navigation.navigate('Reminders')} accessibilityLabel="Go to Calendar & Reminders">
            <Card.Content style={styles.tileContent}>
              <Avatar.Icon size={48} icon="calendar-clock" style={{ backgroundColor: isDark ? 'transparent' : '#fff' }} color={COLORS.primary} accessibilityLabel="Calendar & Reminders icon" />
              <Text style={styles.tileTitle}>Reminders</Text>
            </Card.Content>
          </Card>
        </View>

      </ScrollView>
    </View>
  );
}


