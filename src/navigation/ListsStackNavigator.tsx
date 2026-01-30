// src/navigation/ListsStackNavigator.tsx
import { ListsScreen } from '@/screens/ListsScreen';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';

const Stack = createNativeStackNavigator();

export function ListsStackNavigator(): React.ReactElement {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="ListsMain" component={ListsScreen} />
    </Stack.Navigator>
  );
}
