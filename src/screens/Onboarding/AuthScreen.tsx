import React, { useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { useAuthActions } from '@convex-dev/auth/react';
import { useConvexAuth } from 'convex/react';
import { useTheme } from '@/providers/ThemeProvider';
import * as WebBrowser from 'expo-web-browser';

interface AuthScreenProps {
  onAuthenticated: () => void;
}

/**
 * Initial authentication screen showing Google Sign-In.
 * Implements CC-01 user story.
 */
export function AuthScreen({ onAuthenticated }: AuthScreenProps): React.ReactElement {
  const { theme } = useTheme();
  const { signIn } = useAuthActions();
  const { isAuthenticated, isLoading } = useConvexAuth();
  const [isSigningIn, setIsSigningIn] = React.useState(false);

  useEffect(() => {
    // Configure WebBrowser for better OAuth handling
    WebBrowser.maybeCompleteAuthSession();
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      onAuthenticated();
    }
  }, [isAuthenticated, onAuthenticated]);

  const handleSignIn = async () => {
    setIsSigningIn(true);
    try {
      // Clear any existing auth sessions before starting new one
      await WebBrowser.maybeCompleteAuthSession();
      await signIn('google');
    } catch (error) {
      console.error('Sign in failed:', error);
      setIsSigningIn(false);
    }
  };

  if (isLoading || isSigningIn) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={[styles.loadingText, { color: theme.colors.textSecondary }]}>
          Authenticating...
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.content}>
        <Text style={[styles.title, { color: theme.colors.text }]}>Welcome to</Text>
        <Text style={[styles.titleMain, { color: theme.colors.primary }]}>Awesome Life</Text>
        <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
          Your cottage-core productivity companion
        </Text>

        <TouchableOpacity
          style={[styles.signInButton, { backgroundColor: theme.colors.primary }]}
          onPress={handleSignIn}
          disabled={isSigningIn}
        >
          <Text style={[styles.signInButtonText, { color: theme.colors.background }]}>
            Sign in with Google
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  content: {
    alignItems: 'center',
    maxWidth: 400,
    width: '100%',
  },
  title: {
    fontSize: 24,
    fontWeight: '500',
    marginBottom: 8,
  },
  titleMain: {
    fontSize: 36,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  subtitle: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 48,
  },
  signInButton: {
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 12,
    minWidth: 200,
    alignItems: 'center',
  },
  signInButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
  },
});
