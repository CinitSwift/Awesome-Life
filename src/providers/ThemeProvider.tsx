import React, { createContext, useContext, useState, ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { shadows } from '@/theme/shadows';

/**
 * Theme configuration for cottage-core aesthetic with light and dark modes
 */
interface Theme {
  colors: typeof colors.light;
  spacing: typeof spacing;
  typography: typeof typography;
  shadows: typeof shadows;
  borderRadius: {
    sm: number;
    md: number;
    lg: number;
    xl: number;
  };
  textStyles: {
    display: object;
    heading: object;
    body: object;
    caption: object;
    label: object;
  };
}

interface ThemeContextType {
  theme: Theme;
  isDark: boolean;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

interface ThemeProviderProps {
  children: ReactNode;
}

/**
 * Provides theme context throughout the app with light/dark mode support.
 * Automatically follows system theme preference but allows manual override.
 */
export function ThemeProvider({ children }: ThemeProviderProps): React.ReactElement {
  const systemColorScheme = useColorScheme();
  const [isDark, setIsDark] = useState(() => systemColorScheme === 'dark');

  const toggleTheme = () => {
    setIsDark(!isDark);
  };

  const borderRadius = {
    sm: 4,
    md: 8,
    lg: 12,
    xl: 16,
  };

  const currentColors = isDark ? colors.dark : colors.light;

  const textStyles = {
    display: {
      fontSize: typography.fontSize.xl,
      fontWeight: typography.fontWeight.bold,
      lineHeight: typography.lineHeight.tight,
    },
    heading: {
      fontSize: typography.fontSize.lg,
      fontWeight: typography.fontWeight.semibold,
      lineHeight: typography.lineHeight.tight,
    },
    body: {
      fontSize: typography.fontSize.md,
      fontWeight: typography.fontWeight.regular,
      lineHeight: typography.lineHeight.normal,
    },
    caption: {
      fontSize: typography.fontSize.sm,
      fontWeight: typography.fontWeight.regular,
      lineHeight: typography.lineHeight.normal,
    },
    label: {
      fontSize: typography.fontSize.xs,
      fontWeight: typography.fontWeight.medium,
      lineHeight: typography.lineHeight.tight,
    },
  };

  const theme: Theme = {
    colors: currentColors,
    spacing,
    typography,
    shadows,
    borderRadius,
    textStyles,
  };

  return (
    <ThemeContext.Provider value={{ theme, isDark, toggleTheme }}>{children}</ThemeContext.Provider>
  );
}

/**
 * Hook to access theme context. Must be used within ThemeProvider.
 * @returns Theme context including colors, spacing, and theme toggle function
 */
export function useTheme(): ThemeContextType {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
