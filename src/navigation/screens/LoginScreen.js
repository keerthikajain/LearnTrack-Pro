// File: src/navigation/screens/LoginScreen.js
// Firebase-based login with real-time validation

import { useMemo, useState } from 'react';
import { Alert, Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Button, Card, Text, TextInput, Title } from 'react-native-paper';
import { triggerAuthCheck } from '../../utils/authStateManager';
import { getAuthErrorMessage, signInWithEmail } from '../../utils/firebaseAuth';

// Hero image is optional - gracefully handle if missing
const heroImg = (() => {
  try {
    return require('../../../assets/images/auth-hero.png');
  } catch (error) {
    // Image not found - this is fine, we'll just not show it
    return null;
  }
})();

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginScreen({ navigation }) {
  // Force light mode colors for Login screen
  const COLORS = {
    primary: '#41C6C0',
    primaryDark: '#0E9FA1',
    background: '#FFFFFF',
    surface: '#FFFFFF',
    strong: '#000000',
    muted: '#666666',
    bg: '#F5F5F5',
    accentCoral: '#FF9EA6',
  };

    const styles = StyleSheet.create({
    container: { flex: 1 },
    scroll: {
      flexGrow: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 24,
    },
    hero: { width: 220, height: 160, resizeMode: 'contain', marginBottom: 16 },
    card: {
      width: '100%',
      maxWidth: 420,
      borderRadius: 20,
      paddingVertical: 8,
      backgroundColor: COLORS.surface,
    },
    title: { fontSize: 26, fontWeight: '700', color: COLORS.strong, marginBottom: 4 },
    subtitle: { color: COLORS.muted, marginBottom: 16 },
    input: { marginBottom: 12, backgroundColor: COLORS.surface, borderRadius: 12 },
    button: { borderRadius: 999, marginTop: 8, backgroundColor: COLORS.primary },
    buttonContent: { height: 50 },
    footer: { marginTop: 16, flexDirection: 'row', justifyContent: 'center' },
    link: { color: COLORS.primaryDark, fontWeight: '700' },
    errorText: { color: '#FF4D4F', fontSize: 12, marginTop: 2, marginBottom: 4 },
    accountTypeLabel: {
      fontSize: 16,
      fontWeight: '600',
      color: COLORS.strong,
      marginBottom: 8,
      marginTop: 4,
    },
    accountTypeContainer: {
      marginBottom: 16,
      flexDirection: 'row',
      justifyContent: 'space-around',
    },
    accountTypeOption: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 12,
      paddingHorizontal: 8,
      flex: 1,
      minHeight: 44, // Minimum touch target size
    },
    radioCircle: {
      width: 20,
      height: 20,
      borderRadius: 10,
      borderWidth: 2,
      borderColor: '#D1D5DB',
      marginRight: 12,
      alignItems: 'center',
      justifyContent: 'center',
    },
    radioCircleSelected: {
      borderColor: '#10B981',
    },
    radioInner: {
      width: 10,
      height: 10,
      borderRadius: 5,
      backgroundColor: '#10B981',
    },
    accountTypeText: {
      fontSize: 16,
      color: COLORS.strong,
    },
  });
  
  const [accountType, setAccountType] = useState('student');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({ email: '', password: '' });

  const validateField = (field, value) => {
    switch (field) {
      case 'email':
        return EMAIL_REGEX.test(value.trim()) ? '' : 'Enter a valid email address.';
      case 'password':
        return value ? '' : 'Password is required.';
      default:
        return '';
    }
  };

  const handleChange = (field, setter) => (text) => {
    setter(text);
    // Real-time validation
    const error = validateField(field, text);
    setErrors((prev) => ({ ...prev, [field]: error }));
  };

  const isFormValid = useMemo(
    () => email.trim() && password && Object.values(errors).every((err) => err === ''),
    [email, password, errors]
  );

  const handleLogin = async () => {
    if (!isFormValid || loading) return;

    setLoading(true);
    try {
      const normalizedEmail = email.trim().toLowerCase();
      
      // Sign in with Firebase
      const { user, profile } = await signInWithEmail(normalizedEmail, password);

      // Show welcome popup
      const userName = profile?.fullName || 'User';
      Alert.alert(
        'Welcome Back!',
        `Successfully logged in as ${userName}!`,
        [{ text: 'OK' }]
      );
      
      // Trigger auth check to navigate to Home
      setTimeout(() => {
        if (triggerAuthCheck && typeof triggerAuthCheck === 'function') {
          triggerAuthCheck();
        }
      }, 100);
    } catch (err) {
      console.warn('Login error', err);
      const errorMessage = getAuthErrorMessage(err.code);
      
      // Show inline error for invalid credentials
      if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        setErrors((prev) => ({ 
          ...prev, 
          password: 'Invalid email or password.' 
        }));
      } else {
        Alert.alert('Login Failed', errorMessage);
      }
    } finally {
      setLoading(false);
    }
  };



  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: COLORS.bg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        {heroImg ? (
          <Image source={heroImg} style={styles.hero} accessibilityLabel="Login illustration" />
        ) : null}

        <Card style={styles.card} accessibilityLabel="Login form card">
          <Card.Content>
            <Title style={styles.title}>LearnTrack Pro</Title>
            <Text style={styles.subtitle}>Welcome back</Text>

            <Text style={styles.accountTypeLabel}>Account Type *</Text>
            <View style={styles.accountTypeContainer}>
              <TouchableOpacity 
                style={styles.accountTypeOption}
                onPress={() => setAccountType('student')}
                accessibilityLabel="Select student account type"
                activeOpacity={0.7}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <View style={[styles.radioCircle, accountType === 'student' && styles.radioCircleSelected]}>
                  {accountType === 'student' && <View style={styles.radioInner} />}
                </View>
                <Text style={styles.accountTypeText}>
                  Student
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={styles.accountTypeOption}
                onPress={() => setAccountType('admin')}
                accessibilityLabel="Select admin account type"
                activeOpacity={0.7}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <View style={[styles.radioCircle, accountType === 'admin' && styles.radioCircleSelected]}>
                  {accountType === 'admin' && <View style={styles.radioInner} />}
                </View>
                <Text style={styles.accountTypeText}>
                  Admin
                </Text>
              </TouchableOpacity>
            </View>

            <TextInput
              label="Email"
              value={email}
              onChangeText={handleChange('email', setEmail)}
              keyboardType="email-address"
              autoCapitalize="none"
              style={styles.input}
              accessibilityLabel="Email input"
              mode="outlined"
            />
            {errors.email ? <Text style={styles.errorText}>{errors.email}</Text> : null}

            <TextInput
              label="Password"
              value={password}
              onChangeText={handleChange('password', setPassword)}
              secureTextEntry={!showPassword}
              style={styles.input}
              accessibilityLabel="Password input"
              mode="outlined"
              right={
                <TextInput.Icon
                  icon={showPassword ? 'eye-off' : 'eye'}
                  onPress={() => setShowPassword((prev) => !prev)}
                  accessibilityLabel="Toggle password visibility"
                />
              }
            />
            {errors.password ? (
              <Text style={styles.errorText}>{errors.password}</Text>
            ) : null}

            <Button
              mode="contained"
              onPress={handleLogin}
              loading={loading}
              disabled={!isFormValid || loading}
              style={styles.button}
              contentStyle={styles.buttonContent}
              accessibilityLabel="Login button"
            >
              Log In
            </Button>

            <View style={styles.footer}>
              <Text>Don't have an account? </Text>
              <Text
                style={styles.link}
                onPress={() => navigation.navigate('Signup')}
                accessibilityLabel="Sign up link"
              >
                Sign Up
              </Text>
            </View>
          </Card.Content>
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}


