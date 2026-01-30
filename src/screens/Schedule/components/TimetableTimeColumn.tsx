import { useTheme } from '@/providers/ThemeProvider';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

/**
 * @interface TimetableTimeColumnProps
 * @prop {string} time - Time in 24-hour format (e.g., "14:00")
 * @prop {number} height - Height of the time slot
 * @prop {boolean} isHour - Whether this is a full hour (vs half hour)
 * @prop {boolean} isCurrentTime - Whether this time slot contains the current time
 * @prop {'12h' | '24h'} timeFormat - Time display format
 */
interface TimetableTimeColumnProps {
  time: string;
  height: number;
  isHour: boolean;
  isCurrentTime: boolean;
  timeFormat: '12h' | '24h';
}

/**
 * Time label component for the fixed time column in the timetable.
 * Displays time in 12h or 24h format and highlights the current time.
 * @param {TimetableTimeColumnProps} props - Component props
 * @returns {React.ReactElement} The time label
 */
export function TimetableTimeColumn({
  time,
  height,
  isHour,
  isCurrentTime,
  timeFormat,
}: TimetableTimeColumnProps): React.ReactElement {
  const { theme } = useTheme();

  // Convert 24h time to 12h format if needed
  const formatTime = (time24: string): string => {
    if (timeFormat === '24h') return time24;

    const [hourStr, minute] = time24.split(':');
    const hour = parseInt(hourStr, 10);

    if (hour === 0) return `12:${minute} AM`;
    if (hour < 12) return `${hour}:${minute} AM`;
    if (hour === 12) return `12:${minute} PM`;
    return `${hour - 12}:${minute} PM`;
  };

  // Only show time label for full hours to reduce clutter
  const shouldShowLabel = isHour;

  return (
    <View
      style={[
        styles.container,
        {
          height,
          backgroundColor: isCurrentTime ? theme.colors.accent + '10' : theme.colors.surface,
          borderBottomWidth: 1,
          borderRightWidth: 1,
          borderColor: theme.colors.border,
        },
      ]}
    >
      {shouldShowLabel && (
        <Text
          style={[
            styles.timeLabel,
            {
              color: isCurrentTime ? theme.colors.accent : theme.colors.textSecondary,
              fontSize: theme.typography.fontSize.xs,
              fontWeight: isCurrentTime
                ? theme.typography.fontWeight.medium
                : theme.typography.fontWeight.regular,
            },
          ]}
          numberOfLines={1}
        >
          {formatTime(time)}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  timeLabel: {
    textAlign: 'center',
  },
});
