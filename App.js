/**
 * App.js - Main Application Entry Point
 * 
 * This is the root component of the LearnTrack Pro application.
 * It sets up all the necessary providers and initializes the database.
 */

// Import navigation container for managing app navigation
import { NavigationContainer } from '@react-navigation/native';
// Import React hooks
import { useEffect } from 'react';
// Import polyfill for generating random values (required for UUID generation)
import 'react-native-get-random-values';
// Import Material Design component library provider
import { Provider as PaperProvider } from 'react-native-paper';
// Import custom theme context for light/dark mode
import { ThemeProvider, useTheme } from './src/context/ThemeContext';
// Import main navigation structure
import AppNavigator from './src/navigation';
// Import database initialization function
import { initDB } from './src/navigation/db/sqlite';
// Import theme configuration
import { getTheme } from './src/theme';

/**
 * AppContent Component
 * 
 * Inner component that uses theme context and sets up providers.
 * Separated from App to allow theme context consumption.
 */
function AppContent() {
  // Get current theme mode (light/dark) from context
  const { isDark } = useTheme();
  
  // Get theme configuration based on current mode
  const theme = getTheme(isDark);

  // Initialize database on app startup
  useEffect(() => {
    // Create database tables if they don't exist
    initDB();
  }, []); // Empty dependency array = run once on mount

  return (
    // PaperProvider: Provides Material Design theme to all components
    <PaperProvider theme={theme}>
      {/* NavigationContainer: Manages navigation state and linking */}
      <NavigationContainer>
        {/* AppNavigator: Main navigation structure (stack, tabs, etc.) */}
        <AppNavigator />
      </NavigationContainer>
    </PaperProvider>
  );
}

/**
 * App Component (Root)
 * 
 * Main export that wraps everything in ThemeProvider.
 * This allows theme context to be available throughout the app.
 */
export default function App() {
  return (
    // ThemeProvider: Makes theme state available to all child components
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  );
}

/*
 * KEY POINTS:
 * 
 * 1. COMPONENT HIERARCHY:
 *    App (ThemeProvider) → AppContent (PaperProvider + NavigationContainer) → AppNavigator
 * 
 * 2. INITIALIZATION ORDER:
 *    - Theme context is created first (ThemeProvider)
 *    - Database is initialized on mount (initDB)
 *    - Navigation and UI components are rendered
 * 
 * 3. PROVIDERS:
 *    - ThemeProvider: Manages light/dark mode state
 *    - PaperProvider: Provides Material Design components and styling
 *    - NavigationContainer: Manages navigation state
 * 
 * 4. DATABASE:
 *    - SQLite database is initialized once when app starts
 *    - Creates all necessary tables (courses, assignments, reminders, etc.)
 * 
 * 5. POLYFILLS:
 *    - 'react-native-get-random-values' enables UUID generation for database IDs
 * 
 * 6. SEPARATION OF CONCERNS:
 *    - App: Provides theme context
 *    - AppContent: Consumes theme and sets up other providers
 *    - This pattern allows theme to be used before navigation setup
 */
