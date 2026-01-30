import { Button, Card } from '@/components/base';
import { useTheme } from '@/providers/ThemeProvider';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useQuery } from 'convex/react';
import { api } from '@convex/_generated/api';

interface EventListItemProps {
  event: any; // Can be from events table or generated from weekly patterns
  onMarkCompleted: (eventId: string) => void;
  currentTime?: number;
  userRole?: 'partnerA' | 'partnerB'; // For ownership checking
}

/**
 * A single event item in the agenda list.
 * Handles both one-off events and generated weekly pattern instances.
 */
export function EventListItem({
  event,
  onMarkCompleted,
  currentTime = Date.now(),
  userRole,
}: EventListItemProps): React.ReactElement {
  const { theme } = useTheme();

  // Fetch category data
  const category = useQuery(
    api.categories.getCategoryById,
    event.categoryId ? { categoryId: event.categoryId } : 'skip'
  );

  // Calculate event end time
  const endTime = event.startDateTime + event.duration * 60 * 1000;
  const isOverdue = currentTime > endTime;
  const isOngoing = currentTime >= event.startDateTime && currentTime <= endTime;
  const isFuture = currentTime < event.startDateTime;
  const isCompleted = event.status === 'completed';
  const isFromWeeklyPattern = event.isFromWeeklyPattern || false;

  // Format time display
  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  // Get owner display
  const getOwnerDisplay = (owners: string) => {
    switch (owners) {
      case 'partnerA':
        return '👤';
      case 'partnerB':
        return '👤';
      case 'both':
        return '👥';
      default:
        return '👤';
    }
  };

  // Check if user can complete this event (ownership-based)
  const canUserComplete = userRole && (event.owners === userRole || event.owners === 'both');

  // Determine if completion button should be enabled
  // All events can be "completed" if user has permission
  const canComplete =
    !isCompleted &&
    canUserComplete &&
    (isFromWeeklyPattern ||
      isOverdue ||
      (event.duration === 0 && currentTime >= event.startDateTime));

  // Get accessibility hint for completion button
  const getCompletionHint = () => {
    if (isCompleted) return 'Event already completed';
    if (!canUserComplete) return 'You can only complete your own events or shared events';
    if (isFuture && !isFromWeeklyPattern) return 'Event has not started yet';
    if (isOngoing) return 'Event is currently in progress';
    return 'Mark event as completed';
  };

  const cardStyle = {
    marginBottom: theme.spacing.sm,
    ...(isCompleted && { opacity: 0.7 }),
  };

  return (
    <Card variant="elevated" style={cardStyle}>
      <View style={styles.content}>
        <View style={styles.header}>
          <View style={styles.titleRow}>
            <View
              style={[
                styles.categoryDot,
                { backgroundColor: category?.color || theme.colors.primary },
              ]}
            />
            <Text
              style={[
                styles.title,
                {
                  color: theme.colors.text,
                  fontSize: theme.typography.fontSize.md,
                  fontWeight: theme.typography.fontWeight.semibold,
                },
                isCompleted && styles.completedText,
              ]}
            >
              {event.title}
            </Text>
            <Text style={styles.ownerIcon}>{getOwnerDisplay(event.owners)}</Text>
          </View>

          <Text
            style={[
              styles.timeText,
              {
                color: theme.colors.textSecondary,
                fontSize: theme.typography.fontSize.sm,
              },
            ]}
          >
            {formatTime(event.startDateTime)}
            {event.duration > 0 && ` - ${formatTime(endTime)}`}
          </Text>
        </View>

        {event.notes && (
          <Text
            style={[
              styles.notes,
              {
                color: theme.colors.textSecondary,
                fontSize: theme.typography.fontSize.sm,
                marginTop: theme.spacing.xs,
              },
            ]}
          >
            {event.notes}
          </Text>
        )}

        <View style={styles.footer}>
          {isCompleted ? (
            <View style={styles.completedIndicator}>
              <Text style={styles.completedIcon}>✓</Text>
              <Text
                style={[
                  styles.completedLabel,
                  {
                    color: theme.colors.primary,
                    fontSize: theme.typography.fontSize.sm,
                    fontWeight: theme.typography.fontWeight.medium,
                  },
                ]}
              >
                Completed
              </Text>
            </View>
          ) : (
            <Button
              title="🌱 Mark Completed"
              onPress={() => onMarkCompleted(event._id)}
              size="sm"
              variant="primary"
              disabled={!canComplete}
              style={!canComplete ? { opacity: 0.5 } : undefined}
              accessibilityLabel={`Mark ${event.title} as completed`}
              accessibilityHint={getCompletionHint()}
            />
          )}
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  content: {
    // Content wrapper
  },
  header: {
    marginBottom: 8,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  categoryDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 8,
  },
  title: {
    flex: 1,
  },
  ownerIcon: {
    fontSize: 14,
    marginLeft: 8,
  },
  timeText: {
    // Time text styles applied through theme
  },
  notes: {
    fontStyle: 'italic',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginTop: 12,
  },
  completedIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  completedIcon: {
    fontSize: 16,
    color: '#4CAF50',
    marginRight: 4,
  },
  completedLabel: {
    // Label styles applied through theme
  },
  completedText: {
    textDecorationLine: 'line-through',
    opacity: 0.7,
  },
  weeklyIndicator: {
    fontSize: 12,
    opacity: 0.8,
  },
});
