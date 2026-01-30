import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Platform } from 'react-native';

/**
 * Custom hook that provides consistent safe area padding values.
 * Accounts for tab bar height on different platforms.
 * @returns {Object} Safe area padding values
 */
export function useSafeAreaPadding() {
  const insets = useSafeAreaInsets();

  // Tab bar heights from BottomTabNavigator
  const TAB_BAR_HEIGHT = Platform.OS === 'ios' ? 88 : 70;

  return {
    top: insets.top,
    bottom: Math.max(insets.bottom, TAB_BAR_HEIGHT),
    left: insets.left,
    right: insets.right,
    tabBarHeight: TAB_BAR_HEIGHT,
  };
}
