import React from 'react';
import { View } from 'react-native';
import { AuthenticatedApp } from '@/components/auth/AuthenticatedApp';
import { SignIn } from '@/components/auth/SignIn';
import { AppProviders } from '@/providers';
import { useTheme } from '@/providers/ThemeProvider';
import { useConvexAuth } from 'convex/react';
import { StatusBar } from 'expo-status-bar';
import Toast from 'react-native-toast-message';

/**
 * Main app content with authentication flow.
 * Shows authenticated screens or sign-in based on auth status.
 * Individual screens handle their own safe area needs.
 */
function AppContent() {
  const { theme, isDark } = useTheme();
  const { isAuthenticated } = useConvexAuth();

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      {isAuthenticated ? <AuthenticatedApp /> : <SignIn />}
      <Toast />
    </View>
  );
}

/**
 * Root App component - all providers are now consolidated in AppProviders
 */
export default function App() {
  return (
    <AppProviders>
      <AppContent />
    </AppProviders>
  );
}
