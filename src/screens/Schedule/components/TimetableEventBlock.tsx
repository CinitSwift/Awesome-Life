import { useTheme } from '@/providers/ThemeProvider';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { EventLayout, getTimeSlotIndex, getTimeSlotSpan } from '../utils/overlapDetection';
import { useQuery } from 'convex/react';
import { api } from '@convex/_generated/api';

/**
 * @interface TimetableEventBlockProps
 * @prop {EventLayout} layout - Layout information for positioning
 * @prop {number} timeSlotHeight - Height of each 30-minute slot
 * @prop {boolean} canEdit - Whether the user can edit this event
 * @prop {string | undefined} userRole - Current user's role
 * @prop {() => void} onPress - Handler for event press
 */
interface TimetableEventBlockProps {
  layout: EventLayout;
  timeSlotHeight: number;
  canEdit: boolean;
  userRole: string | undefined;
  onPress: () => void;
}

/**
 * Renders an event block in the timetable grid.
 * Handles positioning, styling, and interaction based on ownership and permissions.
 * @param {TimetableEventBlockProps} props - Component props
 * @returns {React.ReactElement} The event block
 */
export function TimetableEventBlock({
  layout,
  timeSlotHeight,
  canEdit,
  userRole,
  onPress,
}: TimetableEventBlockProps): React.ReactElement {
  const { theme } = useTheme();
  const { event, widthPercent, leftPercent } = layout;

  // Fetch category data
  const category = useQuery(
    api.categories.getCategoryById,
    event.categoryId ? { categoryId: event.categoryId } : 'skip'
  );

  // Calculate vertical position and height
  const topSlotIndex = getTimeSlotIndex(event.startTime);
  const slotSpan = getTimeSlotSpan(event.duration);
  const top = topSlotIndex * timeSlotHeight;
  const height = slotSpan * timeSlotHeight - 2; // 2px gap

  // Determine event styling based on owner and category
  const getEventStyle = () => {
    const isPaused = event.status === 'paused';
    const isShared = event.owners === 'both';
    const isOwn = event.owners === userRole;

    // Use category color if available, otherwise fallback
    const baseColor = category?.color || theme.colors.primary;

    // Adjust opacity based on ownership and status
    let opacity = 1;
    if (isPaused) opacity *= 0.6;
    if (!isOwn && !isShared) opacity *= 0.7; // Partner's events are slightly faded

    return {
      backgroundColor: baseColor + (isPaused ? '40' : '90'), // More transparent if paused
      borderColor: baseColor,
      opacity,
    };
  };

  const eventStyle = getEventStyle();

  return (
    <TouchableOpacity
      style={[
        styles.eventBlock,
        {
          position: 'absolute',
          top,
          left: `${leftPercent}%`,
          width: `${widthPercent}%`,
          height,
          backgroundColor: eventStyle.backgroundColor,
          borderColor: eventStyle.borderColor,
          borderLeftWidth: 3,
          opacity: eventStyle.opacity,
        },
      ]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <View style={styles.eventContent}>
        {/* Show title for all events */}
        {height < 50 ? (
          <Text
            style={[
              styles.eventTitle,
              {
                color: theme.colors.background,
                fontSize: theme.typography.fontSize.xs,
                fontWeight: theme.typography.fontWeight.medium,
              },
            ]}
            numberOfLines={1}
            ellipsizeMode="tail"
          >
            {event.title}
          </Text>
        ) : (
          <>
            <View style={styles.eventHeader}>
              {event.status === 'paused' && <Text style={styles.pausedIndicator}>⏸</Text>}
            </View>
            <Text
              style={[
                styles.eventTitle,
                {
                  color: theme.colors.background,
                  fontSize: theme.typography.fontSize.sm,
                  fontWeight: theme.typography.fontWeight.medium,
                },
              ]}
              numberOfLines={2}
              ellipsizeMode="tail"
            >
              {event.title}
            </Text>
            {height > 70 && (
              <Text
                style={[
                  styles.eventTime,
                  {
                    color: theme.colors.background + 'CC',
                    fontSize: theme.typography.fontSize.xs,
                  },
                ]}
              >
                {event.duration}m
              </Text>
            )}
          </>
        )}

        {/* Lock indicator for non-editable events */}
        {!canEdit && (
          <View style={styles.lockIndicator}>
            <Text style={styles.lockEmoji}>🔒</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  eventBlock: {
    borderRadius: 4,
    padding: 4,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  eventContent: {
    flex: 1,
  },
  eventHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pausedIndicator: {
    fontSize: 12,
  },
  oneOffIndicator: {
    fontSize: 12,
  },
  eventTitle: {
    marginTop: 2,
  },
  eventTime: {
    marginTop: 2,
  },
  lockIndicator: {
    position: 'absolute',
    bottom: 2,
    right: 2,
  },
  lockEmoji: {
    fontSize: 10,
  },
});
