import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft } from 'lucide-react-native';
import { useTheme } from '@/providers/ThemeProvider';

/**
 * @interface HeaderProps
 * @prop {boolean} [showBackButton=true] - Whether to show the back button on the left.
 * @prop {() => void} [onBackPress] - Function to call when back button is pressed.
 * @prop {React.ReactNode} [rightAction] - Optional action element to display on the right.
 * @prop {number} [seedCount=0] - Current seed count to display.
 * @prop {number} [bloomCount=0] - Current bloom count to display.
 * @prop {ViewStyle} [style] - Optional custom styles for the header container.
 */
interface HeaderProps {
  showBackButton?: boolean;
  onBackPress?: () => void;
  rightAction?: React.ReactNode;
  seedCount?: number;
  bloomCount?: number;
  style?: ViewStyle;
}

/**
 * A reusable header component for the Awesome Life app.
 * Displays back button, seed/bloom counts, and optional right action in a single row.
 * @param {HeaderProps} props - The props for the component.
 * @returns {React.ReactElement} A styled header with navigation and status indicators.
 */
const Header: React.FC<HeaderProps> = ({
  showBackButton = true,
  onBackPress,
  rightAction,
  seedCount = 0,
  bloomCount = 0,
  style,
}) => {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.background,
          borderBottomColor: theme.colors.border,
          paddingTop: insets.top + 12,
        },
        style,
      ]}
    >
      {/* Left Section - Back Button or Counters */}
      <View style={styles.leftSection}>
        {showBackButton && onBackPress ? (
          <TouchableOpacity
            style={[styles.backButton, { backgroundColor: theme.colors.surface }]}
            onPress={onBackPress}
            activeOpacity={0.7}
            accessibilityLabel="Go back"
            accessibilityRole="button"
          >
            <ArrowLeft size={18} color={theme.colors.text} />
          </TouchableOpacity>
        ) : (
          <View style={styles.countersContainer}>
            {/* Seed Counter */}
            <View style={[styles.counter, { backgroundColor: theme.colors.surface }]}>
              <Text style={styles.counterIcon}>🌱</Text>
              <Text style={[styles.counterText, { color: theme.colors.text }]}>{seedCount}</Text>
            </View>

            {/* Bloom Counter */}
            <View style={[styles.counter, { backgroundColor: theme.colors.surface }]}>
              <Text style={styles.counterIcon}>🌸</Text>
              <Text style={[styles.counterText, { color: theme.colors.text }]}>{bloomCount}</Text>
            </View>
          </View>
        )}
      </View>

      {/* Center Spacer */}
      <View style={styles.centerSection} />

      {/* Right Section - Optional Action */}
      <View style={styles.rightSection}>{rightAction}</View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  leftSection: {
    flex: 1,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  centerSection: {
    flex: 1,
    justifyContent: 'center',
  },
  rightSection: {
    flex: 1,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  countersContainer: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.15,
    shadowRadius: 3.84,
  },
  counter: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    height: 36,
    borderRadius: 18,
    gap: 6,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.05,
    shadowRadius: 1,
  },
  counterIcon: {
    fontSize: 18,
  },
  counterText: {
    fontSize: 16,
    fontWeight: '600',
  },
});

export { Header };
export default React.memo(Header);
