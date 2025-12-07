import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, View } from 'react-native';
import { useTheme as useAppTheme } from '../context/ThemeContext';
import { useColors } from '../hooks/useColors';

// Auth screens
import LoginScreen from './screens/LoginScreen';
import SignupScreen from './screens/SignupScreen';
import WelcomeScreen from './screens/WelcomeScreen';

// Student app screens
import AssignmentDetailScreen from './screens/AssignmentDetailScreen';
import AssignmentFormScreen from './screens/AssignmentFormScreen';
import AssignmentsScreen from './screens/AssignmentsScreen';
import CourseDetailScreen from './screens/CourseDetailScreen';
import CourseFormScreen from './screens/CourseFormScreen';
import CoursesScreen from './screens/CoursesScreen';
import DashboardScreen from './screens/DashboardScreen';
import HomeScreen from './screens/HomeScreen';
import ProfileScreen from './screens/ProfileScreen';
import RemindersScreen from './screens/RemindersScreen';
import SettingsScreen from './screens/SettingsScreen';
import StudyGoalForm from './screens/StudyGoalForm';
import StudyScreen from './screens/StudyScreen';

// Admin screens - Updated
import AdminDashboardScreen from './screens/AdminDashboardScreen';
import AdminHomeScreen from './screens/AdminHomeScreen';

import { TimerProvider } from '../context/TimerContext';
import { UserProvider } from '../context/UserContext';
import { setAuthCheckCallback } from '../utils/authStateManager';
import { getCurrentUserProfile, onAuthStateChange } from '../utils/firebaseAuth';
import { seedDefaultDataForUser } from './db/defaultData';
import { initDB } from './db/sqlite';
import { UserRoleContext } from './UserRoleContext';

const Stack = createNativeStackNavigator();

// Auth Stack (Welcome, Login, Signup)
function AuthStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="Welcome" component={WelcomeScreen} />
      <Stack.Screen name="Login" component={LoginScreen} options={{ title: 'Login' }} />
      <Stack.Screen name="Signup" component={SignupScreen} options={{ title: 'Sign Up' }} />
    </Stack.Navigator>
  );
}

// Student App Stack (Main app screens for students)
function StudentAppStack() {
  const COLORS = useColors();
  const { isDark } = useAppTheme();
  
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: {
          backgroundColor: isDark ? COLORS.background : COLORS.primary,
        },
        headerTintColor: isDark ? COLORS.strong : '#fff',
        headerTitleStyle: {
          fontWeight: '700',
        },
      }}
    >
      {/* Landing / Hub */}
      <Stack.Screen name="Home" component={HomeScreen} options={{ headerShown: false }} />

      {/* Courses */}
      <Stack.Screen name="Courses" component={CoursesScreen} options={{ title: 'Courses' }} />
      <Stack.Screen name="CourseForm" component={CourseFormScreen} options={{ title: 'Course' }} />
      <Stack.Screen name="CourseDetail" component={CourseDetailScreen} options={{ title: 'Course Details' }} />

      {/* Assignments */}
      <Stack.Screen name="Assignments" component={AssignmentsScreen} options={{ title: 'Assignments' }} />
      <Stack.Screen name="AssignmentForm" component={AssignmentFormScreen} options={{ title: 'Assignment' }} />
      <Stack.Screen name="AssignmentDetail" component={AssignmentDetailScreen} options={{ title: 'Assignment Details' }} />

      {/* App sections */}
      <Stack.Screen name="Dashboard" component={DashboardScreen} options={{ title: 'Dashboard' }} />
      <Stack.Screen name="Study" component={StudyScreen} options={{ headerShown: false }} />
      <Stack.Screen name="StudyGoalForm" component={StudyGoalForm} options={{ title: 'Study Goal' }} />
      <Stack.Screen name="Reminders" component={RemindersScreen} options={{ title: 'Calendar & Reminders' }} />

      {/* Settings & Profile */}
      <Stack.Screen name="Settings" component={SettingsScreen} options={{ title: 'Settings' }} />
      <Stack.Screen name="Profile" component={ProfileScreen} options={{ title: 'Profile' }} />
    </Stack.Navigator>
  );
}

// Admin App Stack (Admin-specific screens)
function AdminAppStack() {
  const COLORS = useColors();
  const { isDark } = useAppTheme();
  
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: {
          backgroundColor: isDark ? COLORS.background : COLORS.primary,
        },
        headerTintColor: isDark ? COLORS.strong : '#fff',
        headerTitleStyle: {
          fontWeight: '700',
        },
      }}
    >
      {/* Admin Home */}
      <Stack.Screen 
        name="AdminHome" 
        component={AdminHomeScreen} 
        options={{ headerShown: false }} 
      />

      {/* Admin can also access student features for management */}
      <Stack.Screen name="Courses" component={CoursesScreen} options={{ title: 'Courses' }} />
      <Stack.Screen name="CourseForm" component={CourseFormScreen} options={{ title: 'Course' }} />
      <Stack.Screen name="CourseDetail" component={CourseDetailScreen} options={{ title: 'Course Details' }} />

      <Stack.Screen name="Assignments" component={AssignmentsScreen} options={{ title: 'Assignments' }} />
      <Stack.Screen name="AssignmentForm" component={AssignmentFormScreen} options={{ title: 'Assignment' }} />
      <Stack.Screen name="AssignmentDetail" component={AssignmentDetailScreen} options={{ title: 'Assignment Details' }} />

      <Stack.Screen name="Dashboard" component={DashboardScreen} options={{ title: 'Dashboard' }} />
      <Stack.Screen name="AdminDashboard" component={AdminDashboardScreen} options={{ title: 'Admin Dashboard' }} />

      <Stack.Screen name="Settings" component={SettingsScreen} options={{ title: 'Settings' }} />
      <Stack.Screen name="Profile" component={ProfileScreen} options={{ title: 'Profile' }} />
    </Stack.Navigator>
  );
}

export default function AppNavigator() {
  const COLORS = useColors();
  const [isLoading, setIsLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [userRole, setUserRole] = useState(null); // 'student', 'admin', or null
  const appState = useRef(AppState.currentState);

  const checkAuthStatus = async () => {
    try {
      // This will be called by Firebase onAuthStateChanged
      // Just trigger a re-render, the actual auth state is managed by Firebase
    } catch (error) {
      console.warn('Error checking auth status', error);
    }
  };

  useEffect(() => {
    // Initialize database first
    initDB().catch(err => console.error('Failed to initialize database:', err));

    // Store the checkAuthStatus function so it can be called from outside
    if (setAuthCheckCallback && typeof setAuthCheckCallback === 'function') {
      setAuthCheckCallback(checkAuthStatus);
    }

    // Listen to Firebase auth state changes
    const unsubscribe = onAuthStateChange(async (user) => {
      if (user) {
        // User is signed in
        // Add small delay to ensure profile is saved to AsyncStorage
        await new Promise(resolve => setTimeout(resolve, 100));
        
        const profile = await getCurrentUserProfile();
        const role = profile?.role || 'student';
        
        console.log('User authenticated with role:', role); // Debug log
        setUserRole(role); // Use role from profile, default to student
        
        // Seed default data for this user if not already done
        try {
          await seedDefaultDataForUser(user.uid);
        } catch (error) {
          console.error('Failed to seed default data:', error);
        }
        
        setAuthenticated(true);
        setIsLoading(false);
      } else {
        // User is signed out
        setAuthenticated(false);
        setUserRole(null);
        setIsLoading(false);
      }
    });

    return () => {
      if (setAuthCheckCallback) {
        setAuthCheckCallback(null);
      }
      unsubscribe();
    };
  }, []);

  // Show full-screen loader while checking authentication
  if (isLoading) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: COLORS.background,
        }}
      >
        <ActivityIndicator size="large" color={COLORS.primary} accessibilityLabel="Loading app" />
      </View>
    );
  }

  // Route based on authentication and role
  if (!authenticated) {
    return <AuthStack />;
  }

  const roleValue = userRole || 'student';

  return (
    <UserProvider>
      <UserRoleContext.Provider value={roleValue}>
        <TimerProvider>
          {roleValue === 'admin' ? <AdminAppStack /> : <StudentAppStack />}
        </TimerProvider>
      </UserRoleContext.Provider>
    </UserProvider>
  );
}
