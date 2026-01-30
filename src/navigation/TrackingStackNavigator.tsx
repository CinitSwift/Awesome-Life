// src/navigation/TrackingStackNavigator.tsx
import { TrackingScreen } from '@/screens/TrackingScreen';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';

const Stack = createNativeStackNavigator();

export function TrackingStackNavigator(): React.ReactElement {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="TrackingMain" component={TrackingScreen} />
    </Stack.Navigator>
  );
}
