import { useTheme } from '@/providers/ThemeProvider';
import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

/**
 * @interface CurrentTimeIndicatorProps
 * @prop {number} timeSlotHeight - Height of each 30-minute slot
 * @prop {number} width - Width of the indicator line
 */
interface CurrentTimeIndicatorProps {
  timeSlotHeight: number;
  width: number;
}

/**
 * Displays a horizontal line indicating the current time on the timetable.
 * Updates every minute to maintain accuracy.
 * @param {CurrentTimeIndicatorProps} props - Component props
 * @returns {React.ReactElement | null} The time indicator or null if outside visible hours
 */
export function CurrentTimeIndicator({
  timeSlotHeight,
  width,
}: CurrentTimeIndicatorProps): React.ReactElement | null {
  const { theme } = useTheme();
  const [currentTime, setCurrentTime] = useState(new Date());

  // Update current time every minute
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000); // Update every minute

    return () => clearInterval(timer);
  }, []);

  // Calculate position based on current time
  const hours = currentTime.getHours();
  const minutes = currentTime.getMinutes();
  const totalMinutes = hours * 60 + minutes;
  const slotIndex = totalMinutes / 30; // 30-minute slots
  const top = slotIndex * timeSlotHeight;

  // Don't render if outside the 24-hour range (shouldn't happen)
  if (hours < 0 || hours >= 24) {
    return null;
  }

  return (
    <View
      style={[
        styles.indicator,
        {
          top,
          width,
          backgroundColor: theme.colors.accent,
        },
      ]}
      pointerEvents="none"
    >
      <View
        style={[
          styles.dot,
          {
            backgroundColor: theme.colors.accent,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  indicator: {
    position: 'absolute',
    height: 2,
    left: 0,
    zIndex: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginLeft: -4,
  },
});
