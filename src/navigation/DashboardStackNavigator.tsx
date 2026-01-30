import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import { DashboardScreen } from '@/screens/DashboardScreen';

export type DashboardStackParamList = {
  DashboardMain: undefined;
};

const Stack = createStackNavigator<DashboardStackParamList>();

/**
 * Stack navigator for dashboard-related screens.
 * Currently only contains the main dashboard screen.
 * @returns {React.ReactElement} The dashboard stack navigator
 */
export function DashboardStackNavigator(): React.ReactElement {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="DashboardMain" component={DashboardScreen} />
    </Stack.Navigator>
  );
}
