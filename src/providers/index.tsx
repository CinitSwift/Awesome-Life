import React from 'react';
import { Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { ConvexAuthProvider } from '@convex-dev/auth/react';
import { ConvexReactClient } from 'convex/react';
import * as SecureStore from 'expo-secure-store';
import { ThemeProvider } from './ThemeProvider';
import { ErrorBoundary } from './ErrorBoundary';
import { NetworkProvider } from './NetworkProvider';
import { ToastProvider } from '@/components/base';

const convex = new ConvexReactClient(process.env.EXPO_PUBLIC_CONVEX_URL!, {
  unsavedChangesWarning: false,
});

const secureStorage = {
  getItem: SecureStore.getItemAsync,
  setItem: SecureStore.setItemAsync,
  removeItem: SecureStore.deleteItemAsync,
};

/**
 * Centralized providers for the Awesome Life app.
 * Consolidates all React Context providers to keep App.tsx clean.
 * @param children - The app component tree
 */
interface AppProvidersProps {
  children: React.ReactNode;
}

/**
 * Wraps the app with all necessary providers in the correct order.
 * Order matters: SafeArea outermost, then auth, then error handling, then theme, then navigation.
 */
export function AppProviders({ children }: AppProvidersProps): React.ReactElement {
  return (
    <SafeAreaProvider>
      <ConvexAuthProvider
        client={convex}
        storage={Platform.OS === 'android' || Platform.OS === 'ios' ? secureStorage : undefined}
      >
        <ErrorBoundary>
          <ThemeProvider>
            <ToastProvider>
              <NetworkProvider>
                <NavigationContainer>{children}</NavigationContainer>
              </NetworkProvider>
            </ToastProvider>
          </ThemeProvider>
        </ErrorBoundary>
      </ConvexAuthProvider>
    </SafeAreaProvider>
  );
}
