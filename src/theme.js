import { MD3DarkTheme, MD3LightTheme } from 'react-native-paper';

// Light theme colors
export const LIGHT_COLORS = {
  primary: '#41C6C0',
  primaryDark: '#0E9FA1',
  accentYellow: '#F5A623',
  accentCoral: '#FF9EA6',
  accentGreen: '#4CAF50',
  accentOrange: '#FF9800',
  background: '#E9FAF8',
  surface: '#FFFFFF',
  card: '#FFFFFF',
  bg: '#E9FAF8',
  strong: '#22313F',
  muted: '#7B8794',
  divider: 'rgba(34, 49, 63, 0.06)',
  accent: '#F5A623',
  coral: '#FF9EA6',
};

// Dark theme colors (Kiro-inspired)
export const DARK_COLORS = {
  primary: '#41C6C0',
  primaryDark: '#0E9FA1',
  accentYellow: '#FFE9A3',
  accentCoral: '#FF9EA6',
  accentGreen: '#81C784',
  accentOrange: '#FFB74D',
  background: '#1a1a1a',
  surface: '#252525',
  card: '#2a2a2a',
  bg: '#1a1a1a',
  strong: '#E8E8E8',
  muted: '#A0A0A0',
  divider: 'rgba(255, 255, 255, 0.1)',
  accent: '#FFE9A3',
  coral: '#FF9EA6',
};

// Get colors based on theme
export const getColors = (isDark) => isDark ? DARK_COLORS : LIGHT_COLORS;

// Get theme based on dark mode
export const getTheme = (isDark) => {
  const colors = getColors(isDark);
  const baseTheme = isDark ? MD3DarkTheme : MD3LightTheme;
  
  return {
    ...baseTheme,
    colors: {
      ...baseTheme.colors,
      primary: colors.primary,
      primaryContainer: colors.primaryDark,
      secondary: colors.accentYellow,
      accent: colors.accentYellow,
      background: colors.background,
      surface: colors.surface,
      surfaceVariant: colors.card,
      text: colors.strong,
      onPrimary: '#FFFFFF',
      onSecondary: colors.strong,
      onBackground: colors.strong,
      onSurface: colors.strong,
      disabled: colors.muted,
      placeholder: colors.muted,
      outline: colors.divider,
    },
    roundness: 12,
    spacing: {
      small: 8,
      base: 16,
      large: 24,
    },
  };
};

// Backward compatibility - default to light theme colors
export const COLORS = LIGHT_COLORS;

// Default export for backward compatibility
export default getTheme(false);
