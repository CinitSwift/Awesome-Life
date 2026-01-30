import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import { ProfileScreen } from '@/screens/Profile/ProfileScreen';
import { FriendGardenScreen } from '@/screens/Friends/FriendGardenScreen';
import { Id } from '@/types/convex';

export type ProfileStackParamList = {
  ProfileHome: undefined;
  FriendGarden: {
    coupleId: Id<'couples'>;
    displayNames: string[];
  };
};

const Stack = createStackNavigator<ProfileStackParamList>();

/**
 * Stack navigator for the Profile tab screens.
 * @returns {React.ReactElement} The Profile stack navigator component.
 */
export function ProfileStackNavigator(): React.ReactElement {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="ProfileHome" component={ProfileScreen} />
      <Stack.Screen name="FriendGarden" component={FriendGardenScreen} />
    </Stack.Navigator>
  );
}
