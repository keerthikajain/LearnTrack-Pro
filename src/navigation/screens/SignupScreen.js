// File: src/navigation/screens/SignupScreen.js
// Firebase-based signup with real-time validation

import { useMemo, useState } from 'react';
import { Alert, Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Button, Card, Text, TextInput, Title } from 'react-native-paper';
import { triggerAuthCheck } from '../../utils/authStateManager';
import { getAuthErrorMessage, signUpWithEmail } from '../../utils/firebaseAuth';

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
const PHONE_REGEX = /^[0-9]{10}$/;
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9]).{8,}$/;

export default function SignupScreen({ navigation }) {
  // Force light mode colors for Signup screen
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
  hero: {
    width: 220,
    height: 160,
    resizeMode: 'contain',
    marginBottom: 16,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 20,
    paddingVertical: 8,
    backgroundColor: COLORS.surface,
  },
  title: { fontSize: 26, fontWeight: '700', color: COLORS.strong, marginBottom: 4 },
  subtitle: { color: COLORS.muted, marginBottom: 16 },
  input: {
    marginBottom: 12,
    backgroundColor: COLORS.surface,
    borderRadius: 12,
  },
  button: {
    borderRadius: 999,
    marginTop: 8,
    backgroundColor: COLORS.primary,
  },
  buttonContent: {
    height: 50,
  },
  errorText: {
    color: '#FF4D4F',
    fontSize: 12,
    marginTop: 2,
    marginBottom: 4,
  },
  footerText: {
    marginTop: 16,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
  link: {
    color: COLORS.primaryDark,
    fontWeight: '700',
  },
  roleLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.strong,
    marginBottom: 8,
    marginTop: 4,
  },
  roleContainer: {
    marginBottom: 16,
    flexDirection: 'row',
    justifyContent: 'flex-start',
    gap: 20,
  },
  roleOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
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
  roleText: {
    fontSize: 16,
    color: COLORS.strong,
  },
});
  
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState('student'); // Default to student
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
  });

  const validateField = (field, value) => {
    switch (field) {
      case 'fullName':
        return value.trim().length >= 3 ? '' : 'Full name must be at least 3 characters.';
      case 'email':
        return EMAIL_REGEX.test(value.trim()) ? '' : 'Enter a valid email address.';
      case 'phone':
        return PHONE_REGEX.test(value.trim()) ? '' : 'Phone number must be 10 digits.';
      case 'password':
        return PASSWORD_REGEX.test(value)
          ? ''
          : 'Password needs 8+ chars, uppercase, lowercase, and a number.';
      default:
        return '';
    }
  };

  const handleChange = (field, setter) => (text) => {
    const nextValue = field === 'phone' ? text.replace(/[^0-9]/g, '') : text;
    setter(nextValue);
    // Real-time validation
    const error = validateField(field, nextValue);
    setErrors((prev) => ({ ...prev, [field]: error }));
  };

  const isFormValid = useMemo(
    () =>
      fullName.trim() &&
      email.trim() &&
      phone.trim() &&
      password &&
      Object.values(errors).every((err) => err === ''),
    [fullName, email, phone, password, errors]
  );

  const handleSignup = async () => {
    if (!isFormValid || loading) return;

    setLoading(true);
    try {
      const normalizedEmail = email.trim().toLowerCase();
      
      // Sign up with Firebase
      const { user, profile } = await signUpWithEmail(normalizedEmail, password, {
        fullName: fullName.trim(),
        phone: phone.trim(),
        role: role // Include role in profile
      });

      // Show welcome popup
      Alert.alert(
        'Welcome!',
        `Account created successfully for ${profile.fullName}!`,
        [{ 
          text: 'OK',
          onPress: () => {
            // Trigger auth check after user dismisses alert
            // This ensures profile is saved and Firebase auth state is updated
            if (triggerAuthCheck && typeof triggerAuthCheck === 'function') {
              triggerAuthCheck();
            }
          }
        }]
      );
    } catch (error) {
      console.warn('Signup error', error);
      const errorMessage = getAuthErrorMessage(error.code);
      
      // Show inline error for email-already-exists
      if (error.code === 'auth/email-already-in-use') {
        setErrors((prev) => ({ 
          ...prev, 
          email: 'An account with this email already exists.' 
        }));
      } else {
        Alert.alert('Signup Failed', errorMessage);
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
          <Image source={heroImg} style={styles.hero} accessibilityLabel="Sign up illustration" />
        ) : null}

        <Card style={styles.card} accessibilityLabel="Signup form card">
          <Card.Content>
            <Title style={styles.title}>LearnTrack Pro</Title>
            <Text style={styles.subtitle}>Create your account</Text>

            <TextInput
              label="Full Name"
              value={fullName}
              onChangeText={handleChange('fullName', setFullName)}
              style={styles.input}
              accessibilityLabel="Full name input"
              mode="outlined"
              autoCapitalize="words"
            />
            {errors.fullName ? (
              <Text style={styles.errorText}>{errors.fullName}</Text>
            ) : null}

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
              label="Phone Number"
              value={phone}
              onChangeText={handleChange('phone', setPhone)}
              keyboardType="number-pad"
              style={styles.input}
              accessibilityLabel="Phone number input"
              mode="outlined"
              maxLength={10}
            />
            {errors.phone ? <Text style={styles.errorText}>{errors.phone}</Text> : null}

            <Text style={styles.roleLabel}>Account Type *</Text>
            <View style={styles.roleContainer}>
              <TouchableOpacity 
                style={styles.roleOption}
                onPress={() => setRole('student')}
                accessibilityLabel="Select student role"
                activeOpacity={0.7}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <View style={[styles.radioCircle, role === 'student' && styles.radioCircleSelected]}>
                  {role === 'student' && <View style={styles.radioInner} />}
                </View>
                <Text style={styles.roleText}>
                  Student
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={styles.roleOption}
                onPress={() => setRole('admin')}
                accessibilityLabel="Select admin role"
                activeOpacity={0.7}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <View style={[styles.radioCircle, role === 'admin' && styles.radioCircleSelected]}>
                  {role === 'admin' && <View style={styles.radioInner} />}
                </View>
                <Text style={styles.roleText}>
                  Admin/Teacher
                </Text>
              </TouchableOpacity>
            </View>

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
              onPress={handleSignup}
              loading={loading}
              disabled={!isFormValid || loading}
              style={styles.button}
              contentStyle={styles.buttonContent}
              accessibilityLabel="Sign up button"
            >
              Sign Up
            </Button>

            <View style={styles.footerText}>
              <Text accessibilityLabel="Go to login question">Already have an account?</Text>
              <Text
                style={styles.link}
                onPress={() => navigation.navigate('Login')}
                accessibilityLabel="Navigate to login"
              >
                Log In
              </Text>
            </View>
          </Card.Content>
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}


