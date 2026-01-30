import { GardenScreen } from '@/screens/Garden/GardenScreen';
import { ShopScreen } from '@/screens/Shop/ShopScreen';
import { InventoryScreen } from '@/screens/Inventory/InventoryScreen';
import { createStackNavigator } from '@react-navigation/stack';
import React from 'react';

export type GardenStackParamList = {
  GardenMain: undefined;
  Shop: undefined;
  Inventory: undefined;
};

const Stack = createStackNavigator<GardenStackParamList>();

/**
 * Stack navigator for the Garden tab, containing the main Garden screen and Shop screen.
 * This allows navigation from the garden to the shop while maintaining the garden tab context.
 */
export function GardenStackNavigator(): React.ReactElement {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="GardenMain" component={GardenScreen} />
      <Stack.Screen name="Shop" component={ShopScreen} />
      <Stack.Screen name="Inventory" component={InventoryScreen} />
    </Stack.Navigator>
  );
}
