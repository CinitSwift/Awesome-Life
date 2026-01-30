import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { useAuthActions } from '@convex-dev/auth/react';
import { makeRedirectUri } from 'expo-auth-session';
import { openAuthSessionAsync } from 'expo-web-browser';
import { useTheme } from '@/providers/ThemeProvider';

const redirectTo = makeRedirectUri();

/**
 * Sign in screen with Google OAuth integration.
 * Creates user documents in Convex after successful authentication.
 */
export function SignIn(): React.ReactElement {
  const { signIn } = useAuthActions();
  const { theme } = useTheme();

  const handleSignIn = async () => {
    try {
      const { redirect } = await signIn('google', { redirectTo });
      if (Platform.OS === 'web') {
        return;
      }
      const result = await openAuthSessionAsync(redirect!.toString(), redirectTo);
      if (result.type === 'success') {
        const { url } = result;
        const code = new URL(url).searchParams.get('code')!;
        await signIn('google', { code });
        // User document creation will be handled by the AuthenticatedApp component
      }
    } catch (error) {
      console.error('Sign in failed:', error);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.content}>
        <Text style={[styles.title, { color: theme.colors.text }]}>Welcome to Awesome Life</Text>
        <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
          Your cottage-core productivity companion
        </Text>

        <TouchableOpacity
          style={[styles.signInButton, { backgroundColor: theme.colors.primary }]}
          onPress={handleSignIn}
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
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 18,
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
});
