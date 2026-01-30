import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import NetInfo from '@react-native-community/netinfo';

interface NetworkContextType {
  isConnected: boolean;
  isInternetReachable: boolean;
}

const NetworkContext = createContext<NetworkContextType | undefined>(undefined);

interface NetworkProviderProps {
  children: ReactNode;
}

/**
 * Provides network connectivity status throughout the app.
 * Shows persistent offline indicator when connection is lost.
 */
export function NetworkProvider({ children }: NetworkProviderProps): React.ReactElement {
  const [isConnected, setIsConnected] = useState(true);
  const [isInternetReachable, setIsInternetReachable] = useState(true);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(state => {
      setIsConnected(state.isConnected ?? false);
      setIsInternetReachable(state.isInternetReachable ?? false);
    });

    return unsubscribe;
  }, []);

  const isOffline = !isConnected || !isInternetReachable;

  return (
    <NetworkContext.Provider value={{ isConnected, isInternetReachable }}>
      <View style={{ flex: 1 }}>
        {isOffline && (
          <View style={styles.offlineContainer}>
            <Text style={styles.offlineText}>📶 You are offline</Text>
          </View>
        )}
        {children}
      </View>
    </NetworkContext.Provider>
  );
}

/**
 * Hook to access network connectivity status.
 * @returns Network context with connection status
 */
export function useNetwork(): NetworkContextType {
  const context = useContext(NetworkContext);
  if (context === undefined) {
    throw new Error('useNetwork must be used within a NetworkProvider');
  }
  return context;
}

const styles = StyleSheet.create({
  offlineContainer: {
    backgroundColor: '#D98B8B', // Muted terracotta for alert
    paddingVertical: 8,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  offlineText: {
    color: '#FFFBF5',
    fontSize: 14,
    fontWeight: '500',
  },
});
