import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { useConvexAuth, useQuery } from 'convex/react';
import { api } from '@convex/_generated/api';
import { BottomTabNavigator } from '@/navigation/BottomTabNavigator';
import { AvatarCreator } from '@/screens/Onboarding/AvatarCreator';
import { useTheme } from '@/providers/ThemeProvider';

/**
 * Handles the authenticated user experience and onboarding flow.
 * Determines which screen to show based on user setup status.
 */
export function AuthenticatedApp(): React.ReactElement {
  const { theme } = useTheme();
  const { isAuthenticated } = useConvexAuth();
  const [userSetupStage, setUserSetupStage] = useState<'loading' | 'avatar' | 'complete'>(
    'loading'
  );

  const currentUser = useQuery(api.users.getCurrentUser);
  const hasProfile = useQuery(api.users.hasCompletedProfile);

  useEffect(() => {
    if (!isAuthenticated) return;

    // Check if we're still loading
    if (hasProfile === undefined || currentUser === undefined) {
      setUserSetupStage('loading');
      return;
    }

    // Check user setup progress - skip pairing, all users start solo
    if (!hasProfile) {
      setUserSetupStage('avatar');
    } else {
      setUserSetupStage('complete');
    }
  }, [currentUser, hasProfile, isAuthenticated]);

  if (userSetupStage === 'loading') {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: theme.colors.background,
        }}
      >
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  if (userSetupStage === 'avatar') {
    return <AvatarCreator onComplete={() => setUserSetupStage('complete')} />;
  }

  return <BottomTabNavigator />;
}
