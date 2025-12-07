import { useState } from 'react';
import { Alert, Modal, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Appbar, Avatar, Card, IconButton, Text } from 'react-native-paper';
import { useTheme } from '../../context/ThemeContext';
import { useColors } from '../../hooks/useColors';
import { signOutUser } from '../../utils/firebaseAuth';


export default function AdminHomeScreen({ navigation }) {
  const COLORS = useColors();
  const { isDark } = useTheme();

  const styles = StyleSheet.create({
    container: { flex: 1 },
    scroll: { flexGrow: 1, padding: 16, paddingBottom: 40 },
    heroCard: { borderRadius: 16, padding: 24, marginBottom: 16, backgroundColor: COLORS.surface, elevation: 3 },
    heroTagline: { fontSize: 24, fontWeight: '700', color: COLORS.strong },
    heroStatsRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 20 },
    heroStat: { alignItems: 'center', flex: 1 },
    statNumber: { fontSize: 28, fontWeight: '700', color: COLORS.strong },
    statLabel: { fontSize: 14, color: COLORS.muted, marginTop: 4 },
    tile: { 
      width: '100%', 
      borderRadius: 12, 
      backgroundColor: COLORS.surface, 
      elevation: 3,
      marginBottom: 16,
      minHeight: 140
    },
    tileContent: { alignItems: 'center', paddingVertical: 20 },
    tileTitle: { marginTop: 12, fontWeight: '700', fontSize: 18, color: COLORS.strong, textAlign: 'center' },
    tileSubtitle: { fontSize: 14, color: COLORS.muted, textAlign: 'center', marginTop: 4 },
    buttonRow: {
      flexDirection: 'row',
      gap: 12,
      marginTop: 'auto',
      marginBottom: 12,
    },
    button: {
      flex: 1,
      borderRadius: 24,
      paddingVertical: 14,
      alignItems: 'center',
    },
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
      paddingTop: 60,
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
  
  const [menuVisible, setMenuVisible] = useState(false);

  function openMenu() {
    setMenuVisible(true);
  }

  function closeMenu() {
    setMenuVisible(false);
  }

  async function handleLogout() {
    closeMenu();
    
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          try {
            await signOutUser();
          } catch (err) {
            console.warn('Error during logout', err);
            Alert.alert('Error', 'Failed to logout. Please try again.');
          }
        },
      },
    ]);
  }

  function handleMenuProfile() {
    closeMenu();
    setTimeout(() => navigation.navigate('Profile'), 100);
  }

  function handleMenuSettings() {
    closeMenu();
    setTimeout(() => navigation.navigate('Settings'), 100);
  }



  return (
    <View style={[styles.container, { backgroundColor: COLORS.background }]}> 
      <Appbar.Header style={{ backgroundColor: isDark ? COLORS.background : COLORS.primary }} accessibilityLabel="App top bar">
        <Appbar.Content title="Admin Panel" titleStyle={{ color: isDark ? COLORS.strong : '#fff', fontWeight: '700' }} />
        <IconButton
          icon="dots-vertical"
          iconColor={isDark ? COLORS.strong : '#fff'}
          size={24}
          onPress={openMenu}
          style={styles.menuButton}
          accessibilityLabel="Open overflow menu"
        />

        <Modal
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

      <ScrollView contentContainerStyle={styles.scroll} accessibilityLabel="Admin home scroll area">


        <Card style={styles.tile} onPress={() => navigation.navigate('AdminDashboard')} accessibilityLabel="Go to Admin Dashboard">
          <Card.Content style={styles.tileContent}>
            <Avatar.Icon size={64} icon="chart-box" style={{ backgroundColor: isDark ? 'transparent' : '#fff' }} color={COLORS.primary} accessibilityLabel="Admin Dashboard icon" />
            <Text style={styles.tileTitle}>Admin Dashboard</Text>
            <Text style={styles.tileSubtitle}>View analytics & statistics</Text>
          </Card.Content>
        </Card>

        <Card style={styles.tile} onPress={() => navigation.navigate('Courses')} accessibilityLabel="Go to Courses">
          <Card.Content style={styles.tileContent}>
            <Avatar.Icon size={64} icon="school-outline" style={{ backgroundColor: isDark ? 'transparent' : '#fff' }} color={COLORS.primary} accessibilityLabel="Courses icon" />
            <Text style={styles.tileTitle}>Courses</Text>
            <Text style={styles.tileSubtitle}>Manage all courses</Text>
          </Card.Content>
        </Card>

        <Card style={styles.tile} onPress={() => navigation.navigate('Assignments')} accessibilityLabel="Go to Assignments">
          <Card.Content style={styles.tileContent}>
            <Avatar.Icon size={64} icon="clipboard-list" style={{ backgroundColor: isDark ? 'transparent' : '#fff' }} color={COLORS.primary} accessibilityLabel="Assignments icon" />
            <Text style={styles.tileTitle}>Assignments</Text>
            <Text style={styles.tileSubtitle}>Manage all assignments</Text>
          </Card.Content>
        </Card>



      </ScrollView>
    </View>
  );
}





