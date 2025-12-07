import { useTheme } from '../context/ThemeContext';
import { getColors } from '../theme';

export function useColors() {
  const { isDark } = useTheme();
  return getColors(isDark);
}
