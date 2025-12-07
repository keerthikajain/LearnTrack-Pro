// File: src/navigation/screens/ProfileScreen.js
// Profile screen showing user information

import { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { Avatar, Button, Card, Text, TextInput, Title } from 'react-native-paper';
import { useColors } from '../../hooks/useColors';
import { getCurrentUserProfile, signOutUser, updateUserProfile } from '../../utils/firebaseAuth';

/**
 * Profile screen
 * - Shows avatar, full name, email, phone
 * - Settings button (navigates to Settings)
 * - Logout clears user data and navigates to Login
 * - Accessibility labels on interactive elements
 */
export default function ProfileScreen({ navigation }) {
  const COLORS = useColors();

    const styles = StyleSheet.create({
    container: {
      padding: 16,
      paddingBottom: 40,
    },
    card: {
      borderRadius: 20,
      paddingVertical: 24,
      elevation: 3,
      backgroundColor: COLORS.surface,
      marginBottom: 16,
    },
    content: {
      alignItems: 'center',
    },
    name: {
      marginTop: 16,
      fontWeight: '700',
      color: COLORS.strong,
      fontSize: 24,
      textAlign: 'center',
    },
    role: {
      marginTop: 8,
      fontSize: 16,
      fontWeight: '600',
      color: COLORS.primary,
    },
    infoCard: {
      borderRadius: 20,
      elevation: 3,
      backgroundColor: COLORS.surface,
      marginBottom: 16,
    },
    sectionTitle: {
      fontWeight: '700',
      color: COLORS.strong,
      marginBottom: 12,
      fontSize: 18,
    },
    infoRow: {
      marginBottom: 12,
    },
    infoLabel: {
      fontSize: 12,
      color: COLORS.muted,
      marginBottom: 4,
      textTransform: 'uppercase',
      letterSpacing: 0.5,
    },
    infoValue: {
      fontSize: 16,
      color: COLORS.strong,
      fontWeight: '500',
    },
    infoText: {
      color: COLORS.muted,
      lineHeight: 20,
      fontSize: 14,
    },
    buttonsContainer: {
      gap: 12,
    },
    actionButton: {
      borderRadius: 24,
    },
    buttonContent: {
      height: 48,
    },
  });
  
  const [profile, setProfile] = useState({ fullName: '', email: '', phone: '', role: 'student' });
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [editedProfile, setEditedProfile] = useState({ fullName: '', email: '', phone: '' });

  useEffect(() => {
    loadProfile();
  }, []);

  async function loadProfile() {
    try {
      const userProfile = await getCurrentUserProfile();
      console.log('Loaded profile:', userProfile);
      if (userProfile) {
        const profileData = {
          fullName: userProfile.fullName || userProfile.name || 'User',
          email: userProfile.email || 'user@example.com',
          phone: userProfile.phone || '',
          role: userProfile.role || 'student',
        };
        setProfile(profileData);
        setEditedProfile({
          fullName: profileData.fullName,
          email: profileData.email,
          phone: profileData.phone
        });
      }
    } catch (err) {
      console.warn('Profile load error', err);
    } finally {
      setLoading(false);
    }
  }

  async function handleSaveProfile() {
    try {
      setLoading(true);
      
      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(editedProfile.email)) {
        Alert.alert('Invalid Email', 'Please enter a valid email address.');
        setLoading(false);
        return;
      }
      
      const updates = {
        fullName: editedProfile.fullName.trim(),
        email: editedProfile.email.trim(),
        phone: editedProfile.phone.trim()
      };
      
      await updateUserProfile(updates);
      
      // Update local state
      setProfile(prev => ({
        ...prev,
        fullName: updates.fullName,
        email: updates.email,
        phone: updates.phone
      }));
      
      setIsEditing(false);
      
      if (updates.email !== profile.email) {
        Alert.alert(
          'Success', 
          'Profile updated successfully! Your email has been changed. You can now login with your new email.'
        );
      } else {
        Alert.alert('Success', 'Profile updated successfully!');
      }
    } catch (err) {
      console.warn('Profile update error', err);
      if (err.code === 'auth/requires-recent-login') {
        Alert.alert(
          'Re-authentication Required', 
          'For security reasons, please logout and login again to change your email.'
        );
      } else if (err.code === 'auth/email-already-in-use') {
        Alert.alert('Error', 'This email is already in use by another account.');
      } else {
        Alert.alert('Error', 'Failed to update profile. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  }

  function handleCancelEdit() {
    setEditedProfile({
      fullName: profile.fullName,
      email: profile.email,
      phone: profile.phone
    });
    setIsEditing(false);
  }

  async function handleLogout() {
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

  // Get initials for avatar
  const getInitials = (name) => {
    if (!name) return 'ST';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  return (
    <ScrollView
      contentContainerStyle={[styles.container, { backgroundColor: COLORS.background }]}
      accessibilityLabel="Profile screen"
    >
      {/* Profile Header Card */}
      <Card style={styles.card} accessibilityLabel="Profile card">
        <Card.Content style={styles.content}>
          <Avatar.Text
            size={96}
            label={getInitials(profile.fullName)}
            style={{ backgroundColor: COLORS.primary }}
            accessibilityLabel="User avatar"
          />
          <Title style={styles.name} accessibilityLabel="User name">
            {profile.fullName}
          </Title>
          <Text style={styles.role} accessibilityLabel="User role">
            {profile.role === 'admin' ? '👨‍🏫 Admin/Teacher' : '👨‍🎓 Student'}
          </Text>
          <Text style={[styles.infoValue, { marginTop: 8, fontSize: 14 }]}>{profile.email}</Text>
        </Card.Content>
      </Card>

      {/* Account Details Card - Editable */}
      <Card style={styles.infoCard} accessibilityLabel="Account details card">
        <Card.Content>
          <Title style={styles.sectionTitle}>Account Details</Title>
          
          {isEditing ? (
            <>
              <TextInput
                label="Name"
                value={editedProfile.fullName}
                onChangeText={(text) => setEditedProfile(prev => ({ ...prev, fullName: text }))}
                mode="outlined"
                style={{ marginBottom: 12, backgroundColor: COLORS.surface }}
              />
              
              <TextInput
                label="Email"
                value={editedProfile.email}
                onChangeText={(text) => setEditedProfile(prev => ({ ...prev, email: text }))}
                mode="outlined"
                keyboardType="email-address"
                autoCapitalize="none"
                style={{ marginBottom: 12, backgroundColor: COLORS.surface }}
                placeholder="Enter email address"
              />
              
              <TextInput
                label="Phone"
                value={editedProfile.phone}
                onChangeText={(text) => setEditedProfile(prev => ({ ...prev, phone: text }))}
                mode="outlined"
                keyboardType="phone-pad"
                style={{ marginBottom: 12, backgroundColor: COLORS.surface }}
                placeholder="Enter phone number"
              />

              <View style={{ flexDirection: 'row', gap: 12, marginTop: 16 }}>
                <Button
                  mode="outlined"
                  onPress={handleCancelEdit}
                  style={[styles.actionButton, { flex: 1 }]}
                  disabled={loading}
                >
                  Cancel
                </Button>
                <Button
                  mode="contained"
                  onPress={handleSaveProfile}
                  style={[styles.actionButton, { flex: 1, backgroundColor: COLORS.primary }]}
                  loading={loading}
                  disabled={loading}
                >
                  Save
                </Button>
              </View>
            </>
          ) : (
            <>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Name</Text>
                <Text style={styles.infoValue}>{profile.fullName}</Text>
              </View>
              
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Email</Text>
                <Text style={styles.infoValue}>{profile.email}</Text>
              </View>
              
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Phone</Text>
                <Text style={styles.infoValue}>{profile.phone || 'Not provided'}</Text>
              </View>

              <Button
                mode="outlined"
                onPress={() => setIsEditing(true)}
                style={[styles.actionButton, { marginTop: 16 }]}
                icon="pencil"
                accessibilityLabel="Edit profile"
              >
                Edit Profile
              </Button>
            </>
          )}
        </Card.Content>
      </Card>

      {/* Action Buttons */}
      <View style={styles.buttonsContainer}>
        <Button
          mode="contained"
          onPress={() => navigation.navigate('Settings')}
          style={[styles.actionButton, { backgroundColor: COLORS.primary }]}
          contentStyle={styles.buttonContent}
          icon="cog"
          accessibilityLabel="Open Settings"
        >
          Settings
        </Button>

        <Button
          mode="outlined"
          onPress={handleLogout}
          style={styles.actionButton}
          contentStyle={styles.buttonContent}
          icon="logout"
          accessibilityLabel="Logout"
        >
          Logout
        </Button>
      </View>
    </ScrollView>
  );
}

