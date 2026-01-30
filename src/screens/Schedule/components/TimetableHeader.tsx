import { useTheme } from '@/providers/ThemeProvider';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

/**
 * @interface TimetableHeaderProps
 * @prop {number} dayNumber - Day of the week (1-7, where 1 is Monday)
 * @prop {string} dayName - Short day name (e.g., "Mon")
 * @prop {string} fullDayName - Full day name (e.g., "Monday")
 * @prop {boolean} isToday - Whether this day is today
 * @prop {number} width - Width of the header cell
 */
interface TimetableHeaderProps {
  dayNumber: number;
  dayName: string;
  fullDayName: string;
  isToday: boolean;
  width: number;
}

/**
 * Header component for each day column in the timetable.
 * Displays the day name and highlights today.
 * @param {TimetableHeaderProps} props - Component props
 * @returns {React.ReactElement} The day header
 */
export function TimetableHeader({
  dayNumber,
  dayName,
  fullDayName,
  isToday,
  width,
}: TimetableHeaderProps): React.ReactElement {
  const { theme } = useTheme();

  // Get the current date for today's date number
  const todayDate = isToday ? new Date().getDate() : null;

  return (
    <View
      style={[
        styles.container,
        {
          width,
          backgroundColor: isToday ? theme.colors.primary + '15' : theme.colors.surface,
          borderRightWidth: 1,
          borderBottomWidth: 1,
          borderColor: theme.colors.border,
        },
      ]}
    >
      <Text
        style={[
          styles.dayName,
          {
            color: isToday ? theme.colors.primary : theme.colors.text,
            fontSize: theme.typography.fontSize.md,
            fontWeight: isToday
              ? theme.typography.fontWeight.semibold
              : theme.typography.fontWeight.medium,
          },
        ]}
      >
        {dayName}
      </Text>
      {isToday && todayDate && (
        <View
          style={[
            styles.todayBadge,
            {
              backgroundColor: theme.colors.primary,
            },
          ]}
        >
          <Text
            style={[
              styles.todayDate,
              {
                color: theme.colors.background,
                fontSize: theme.typography.fontSize.sm,
                fontWeight: theme.typography.fontWeight.bold,
              },
            ]}
          >
            {todayDate}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 8,
  },
  dayName: {
    textAlign: 'center',
  },
  todayBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 4,
  },
  todayDate: {
    textAlign: 'center',
  },
});
