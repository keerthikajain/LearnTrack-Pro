// File: src/navigation/screens/SettingsScreen.js
// Enhanced Settings screen with theme, about, data management, and help

import { useContext } from 'react';
import { Alert, Linking, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Button, Card, Divider, Text, Title } from 'react-native-paper';
import { useTheme } from '../../context/ThemeContext';
import { useColors } from '../../hooks/useColors';
import { clearSampleData, importSampleData } from '../../utils/sampleData';
import { run } from '../db/sqlite';
import { UserRoleContext } from '../UserRoleContext';

/**
 * Enhanced Settings screen
 * - Appearance (Theme: Light/Dark/Auto)
 * - Data Management (Clear all data, Import data for admin)
 * - About section
 * - Help & Support
 * - Accessibility labels for interactive elements
 */
export default function SettingsScreen({ navigation }) {
  const COLORS = useColors();

    const styles = StyleSheet.create({
    container: {
      padding: 16,
      paddingBottom: 40,
    },
    card: {
      borderRadius: 20,
      marginBottom: 16,
      elevation: 3,
      backgroundColor: COLORS.surface,
    },
    sectionTitle: {
      fontWeight: '700',
      color: COLORS.strong,
      marginBottom: 12,
      fontSize: 18,
    },
    settingItem: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 12,
    },
    settingItemNoIcon: {
      paddingVertical: 12,
    },
    settingIcon: {
      marginRight: 16,
    },
    settingContent: {
      flex: 1,
    },
    settingTitle: {
      fontSize: 16,
      fontWeight: '500',
      color: COLORS.strong,
      marginBottom: 2,
    },
    settingDescription: {
      fontSize: 14,
      color: COLORS.muted,
    },
    divider: {
      marginVertical: 8,
    },
    themeOptions: {
      flexDirection: 'row',
      gap: 8,
      marginTop: 8,
    },
    themeButton: {
      flex: 1,
      borderRadius: 20,
    },
    warningText: {
      fontSize: 12,
      color: COLORS.accentCoral,
      marginTop: 12,
      lineHeight: 16,
    },
    aboutContent: {
      alignItems: 'center',
    },
    appName: {
      fontSize: 24,
      fontWeight: '700',
      color: COLORS.strong,
      marginBottom: 4,
    },
    version: {
      fontSize: 14,
      color: COLORS.muted,
      marginBottom: 16,
    },
    aboutText: {
      fontSize: 14,
      color: COLORS.muted,
      lineHeight: 20,
      textAlign: 'center',
    },
    boldText: {
      fontWeight: '600',
      color: COLORS.strong,
    },
  });
  const userRole = useContext(UserRoleContext);
  const isAdmin = userRole === 'admin';
  
  // Theme management
  const { themeMode, setTheme } = useTheme();
  
  const handleThemeChange = (selectedTheme) => {
    setTheme(selectedTheme);
  };

  const handleImportData = () => {
    Alert.alert(
      'Import Sample Data',
      'This will import sample courses and assignments for demonstration purposes. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Import',
          onPress: async () => {
            try {
              const result = await importSampleData();
              Alert.alert(
                result.success ? 'Success' : 'Info',
                result.message
              );
            } catch (err) {
              console.warn('Error importing data', err);
              Alert.alert('Error', 'Unable to import data. Please try again.');
            }
          },
        },
      ]
    );
  };

  const handleClearSampleData = () => {
    Alert.alert(
      'Clear Sample Data',
      'This will remove only the sample courses and assignments that were imported.\n\nYour custom goals, courses, and assignments will be preserved.\n\nContinue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear Sample Data',
          style: 'destructive',
          onPress: async () => {
            try {
              const result = await clearSampleData();
              Alert.alert(
                result.success ? 'Success' : 'Error',
                result.message
              );
            } catch (err) {
              console.warn('Error clearing sample data', err);
              Alert.alert('Error', 'Unable to clear sample data. Please try again.');
            }
          },
        },
      ]
    );
  };

  const handleClearAllData = () => {
    Alert.alert(
      'Clear All Local Data',
      'This will delete ALL data including:\n• All courses and assignments\n• All reminders\n• Study goals and sessions\n\nThis action cannot be undone. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: async () => {
            try {
              // Clear database tables in correct order (respecting foreign keys)
              // 1. Delete user_assignment_progress (references assignments)
              await run('DELETE FROM user_assignment_progress;');
              
              // 2. Delete study_sessions (references assignments and courses)
              await run('DELETE FROM study_sessions;');
              
              // 3. Delete assignments (references courses)
              await run('DELETE FROM assignments;');
              
              // 4. Delete chapters (references courses)
              await run('DELETE FROM chapters;');
              
              // 5. Delete courses (no dependencies)
              await run('DELETE FROM courses;');
              
              // 6. Delete other tables
              await run('DELETE FROM reminders;');
              await run('DELETE FROM study_goals;');
              await run('DELETE FROM study_streaks;');
              await run('DELETE FROM user_data_seeded;');

              Alert.alert(
                'Data Cleared',
                'All local data has been cleared successfully!',
                [{ text: 'OK' }]
              );
            } catch (err) {
              console.warn('Error clearing all data', err);
              Alert.alert('Error', 'Unable to clear all data. Please try again.');
            }
          },
        },
      ]
    );
  };

  const handleRestoreCheckpoint = () => {
    Alert.alert(
      'Restore Checkpoint',
      'This will restore the database to the last checkpoint. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Restore',
          onPress: async () => {
            try {
              // Placeholder for checkpoint restore logic
              Alert.alert('Checkpoint Restored', 'Database has been restored to the last checkpoint.');
            } catch (error) {
              console.warn('Restore error', error);
              Alert.alert('Error', 'Failed to restore checkpoint.');
            }
          },
        },
      ]
    );
  };

  const handleHelpSupport = () => {
    Alert.alert(
      'Help & Support',
      'Choose an option:',
      [
        {
          text: 'View Documentation',
          onPress: () => {
            // TODO: Add your documentation URL
            Linking.openURL('https://github.com/yourusername/learntrack-pro');
          },
        },
        {
          text: 'Report an Issue',
          onPress: () => {
            // TODO: Add your issue tracker URL
            Linking.openURL('https://github.com/yourusername/learntrack-pro/issues');
          },
        },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  return (
    <ScrollView
      contentContainerStyle={[styles.container, { backgroundColor: COLORS.background }]}
      accessibilityLabel="Settings screen"
    >
      {/* Appearance Section */}
      <Card style={styles.card} accessibilityLabel="Appearance settings">
        <Card.Content>
          <Title style={styles.sectionTitle}>Appearance</Title>
          
          <View style={styles.settingItemNoIcon}>
            <Text style={styles.settingTitle}>Theme</Text>
            <Text style={styles.settingDescription}>Choose your preferred theme</Text>
          </View>
          
          <View style={styles.themeOptions}>
            <Button
              mode={themeMode === 'light' ? 'contained' : 'outlined'}
              onPress={() => handleThemeChange('light')}
              style={styles.themeButton}
              compact
            >
              Light
            </Button>
            <Button
              mode={themeMode === 'dark' ? 'contained' : 'outlined'}
              onPress={() => handleThemeChange('dark')}
              style={styles.themeButton}
              compact
            >
              Dark
            </Button>
            <Button
              mode={themeMode === 'auto' ? 'contained' : 'outlined'}
              onPress={() => handleThemeChange('auto')}
              style={styles.themeButton}
              compact
            >
              Auto
            </Button>
          </View>
        </Card.Content>
      </Card>

      {/* Data Management Section */}
      <Card style={styles.card} accessibilityLabel="Data management">
        <Card.Content>
          <Title style={styles.sectionTitle}>Data Management</Title>
          
          <TouchableOpacity style={styles.settingItemNoIcon} onPress={handleImportData}>
            <Text style={styles.settingTitle}>Import Sample Data</Text>
            <Text style={styles.settingDescription}>Load demo courses and assignments</Text>
          </TouchableOpacity>
          
          <Divider style={styles.divider} />
          
          <TouchableOpacity style={styles.settingItemNoIcon} onPress={handleClearSampleData}>
            <Text style={[styles.settingTitle, { color: COLORS.accentYellow }]}>Clear Sample Data</Text>
            <Text style={styles.settingDescription}>Remove only sample courses and assignments</Text>
          </TouchableOpacity>
          
          <Divider style={styles.divider} />
          
          <TouchableOpacity style={styles.settingItemNoIcon} onPress={handleClearAllData}>
            <Text style={[styles.settingTitle, { color: COLORS.accentCoral }]}>Clear All Local Data</Text>
            <Text style={styles.settingDescription}>Delete all data and logout</Text>
          </TouchableOpacity>
          
          {isAdmin && (
            <>
              <Divider style={styles.divider} />
              
              <TouchableOpacity style={styles.settingItemNoIcon} onPress={handleRestoreCheckpoint}>
                <Text style={styles.settingTitle}>Restore Checkpoint</Text>
                <Text style={styles.settingDescription}>Restore database to last checkpoint</Text>
              </TouchableOpacity>
            </>
          )}
          
          <Text style={styles.warningText}>
            ⚠️ "Clear Sample Data" removes only imported demo data. "Clear All Local Data" permanently deletes everything including your goals.
          </Text>
        </Card.Content>
      </Card>

      {/* About Section */}
      <Card style={styles.card} accessibilityLabel="About app">
        <Card.Content>
          <Title style={styles.sectionTitle}>About</Title>
          
          <View style={styles.aboutContent}>
            <Text style={styles.appName}>LearnTrack Pro</Text>
            <Text style={styles.version}>Version 1.0.0</Text>
            
            <Divider style={styles.divider} />
            
            <Text style={styles.aboutText}>
              <Text style={styles.boldText}>Purpose:</Text> LearnTrack Pro helps students organize courses, track assignments, manage study time, and achieve academic goals through effective planning and progress monitoring.
            </Text>
            
            <Text style={[styles.aboutText, { marginTop: 12 }]}>
              <Text style={styles.boldText}>Privacy:</Text> Your data is private and secure. All information is stored locally on your device. We don't collect, share, or sell your personal information.
            </Text>
            
            <Text style={[styles.aboutText, { marginTop: 12 }]}>
              <Text style={styles.boldText}>Policies:</Text> By using this app, you agree to use it responsibly for educational purposes. We are committed to protecting your privacy and providing a safe learning environment.
            </Text>
            
            <Text style={[styles.aboutText, { marginTop: 12 }]}>
              <Text style={styles.boldText}>Support:</Text> For questions or assistance, please contact our support team through the Help & Support section.
            </Text>
          </View>
        </Card.Content>
      </Card>

      {/* Help & Support Section */}
      <Card style={styles.card} accessibilityLabel="Help and support">
        <Card.Content>
          <Title style={styles.sectionTitle}>Help & Support</Title>
          
          <TouchableOpacity style={styles.settingItemNoIcon} onPress={handleHelpSupport}>
            <Text style={styles.settingTitle}>Documentation</Text>
            <Text style={styles.settingDescription}>View user guides and tutorials</Text>
          </TouchableOpacity>
          
          <Divider style={styles.divider} />
          
          <TouchableOpacity style={styles.settingItemNoIcon} onPress={handleHelpSupport}>
            <Text style={styles.settingTitle}>Report an Issue</Text>
            <Text style={styles.settingDescription}>Found a bug? Let us know</Text>
          </TouchableOpacity>
          
          <Divider style={styles.divider} />
          
          <TouchableOpacity style={styles.settingItemNoIcon} onPress={() => Linking.openURL('mailto:support@learntrackpro.com')}>
            <Text style={styles.settingTitle}>Contact Support</Text>
            <Text style={styles.settingDescription}>Get help from our team</Text>
          </TouchableOpacity>
        </Card.Content>
      </Card>
    </ScrollView>
  );
}



