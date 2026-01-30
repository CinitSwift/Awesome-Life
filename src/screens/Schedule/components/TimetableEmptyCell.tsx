import { useTheme } from '@/providers/ThemeProvider';
import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';

/**
 * @interface TimetableEmptyCellProps
 * @prop {number} day - Day of the week (1-7)
 * @prop {string} time - Time in "HH:MM" format
 * @prop {number} height - Height of the cell
 * @prop {() => void} onPress - Handler for cell press
 * @prop {boolean} isCurrentTime - Whether this cell contains the current time
 */
interface TimetableEmptyCellProps {
  day: number;
  time: string;
  height: number;
  onPress: () => void;
  isCurrentTime: boolean;
}

/**
 * Empty cell component for the timetable grid.
 * Handles user interaction for creating new events at specific time slots.
 * @param {TimetableEmptyCellProps} props - Component props
 * @returns {React.ReactElement} The empty cell
 */
export function TimetableEmptyCell({
  day,
  time,
  height,
  onPress,
  isCurrentTime,
}: TimetableEmptyCellProps): React.ReactElement {
  const { theme } = useTheme();

  return (
    <TouchableOpacity
      style={[
        styles.container,
        {
          height,
          backgroundColor: isCurrentTime ? theme.colors.accent + '05' : 'transparent',
          borderBottomWidth: 1,
          borderRightWidth: 1,
          borderColor: theme.colors.border,
        },
      ]}
      onPress={onPress}
      activeOpacity={0.3}
    >
      {/* Visual hint on hover/press */}
      <View style={styles.hintContainer}>
        {/* Could add a plus icon or other visual cue here on press */}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    // Empty cell styles
  },
  hintContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
