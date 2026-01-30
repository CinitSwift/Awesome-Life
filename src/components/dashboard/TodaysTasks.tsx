import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  ViewStyle,
} from 'react-native';
import { useTheme } from '@/providers/ThemeProvider';
import { Card, useToast } from '@/components/base';
import { Circle, Clock } from 'lucide-react-native';
import { useQuery, useMutation } from 'convex/react';
import { api } from '@convex/_generated/api';
import { Doc } from '@convex/_generated/dataModel';
import { useNavigation } from '@react-navigation/native';

interface TodaysTasksProps {
  userRole?: 'partnerA' | 'partnerB';
  onTaskComplete?: () => void;
  style?: ViewStyle;
}

/**
 * Displays today's tasks/events in a compact list format.
 * Allows quick completion of tasks directly from the dashboard.
 * @param {TodaysTasksProps} props - Component props
 * @returns {React.ReactElement} Today's tasks component
 */
export function TodaysTasks({
  userRole,
  onTaskComplete,
  style,
}: TodaysTasksProps): React.ReactElement {
  const { theme } = useTheme();
  const navigation = useNavigation<any>();
  const { showToast } = useToast();

  // Queries and mutations
  const todaysAgenda = useQuery(api.events.getTodaysAgenda);
  const markCompleted = useMutation(api.events.markEventCompleted);
  const markWeeklyCompleted = useMutation(api.events.markWeeklyEventCompleted);

  // Filter and sort events
  const userEvents = useMemo(() => {
    if (!todaysAgenda || !userRole) return [];

    return todaysAgenda
      .filter(event => {
        const isUserEvent = event.owners === userRole || event.owners === 'both';
        const isIncomplete = event.status !== 'completed';
        return isUserEvent && isIncomplete;
      })
      .sort((a, b) => a.startDateTime - b.startDateTime)
      .slice(0, 5); // Show max 5 tasks
  }, [todaysAgenda, userRole]);

  // Handle task completion
  const handleMarkCompleted = async (eventId: string) => {
    try {
      if (eventId.startsWith('weekly_')) {
        const weeklyEventId = eventId.replace('weekly_', '') as Doc<'weeklyEvents'>['_id'];
        await markWeeklyCompleted({ weeklyEventId });
      } else {
        await markCompleted({ eventId: eventId as Doc<'events'>['_id'] });
      }
      showToast('Task completed! 🌱', 'success', {
        icon: '✅',
        duration: 2000,
      });
      onTaskComplete?.();
    } catch (error) {
      console.error('Error marking task completed:', error);
      showToast('Failed to complete task', 'error');
    }
  };

  // Format time
  const formatTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
    });
  };

  // Get time status
  const getTimeStatus = (startTime: number, endTime: number) => {
    const now = Date.now();
    if (now < startTime) {
      const diff = startTime - now;
      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      if (hours > 0) return `in ${hours}h ${minutes}m`;
      return `in ${minutes}m`;
    }
    if (now > endTime) return 'Overdue';
    return 'Now';
  };

  if (!todaysAgenda) {
    return (
      <Card variant="elevated" style={{ ...styles.container, ...style }}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="small" color={theme.colors.primary} />
        </View>
      </Card>
    );
  }

  if (userEvents.length === 0) {
    return (
      <Card variant="elevated" style={{ ...styles.container, ...styles.emptyCard, ...style }}>
        <View style={styles.emptyContainer}>
          <Text style={[styles.emptyIcon, { fontSize: 48 }]}>🎉</Text>
          <Text style={[styles.emptyText, { color: theme.colors.text }]}>All caught up!</Text>
          <Text style={[styles.emptySubtext, { color: theme.colors.textSecondary }]}>
            No tasks remaining for today
          </Text>
        </View>
      </Card>
    );
  }

  return (
    <Card variant="elevated" style={{ ...styles.container, ...style }}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.colors.text }]}>Today&apos;s Tasks</Text>
        <TouchableOpacity
          onPress={() => navigation.navigate('Schedule')}
          accessibilityLabel="View all tasks"
        >
          <Text style={[styles.viewAllText, { color: theme.colors.primary }]}>View All</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.taskList}>
        {userEvents.map(event => {
          const endTime = event.startDateTime + event.duration * 60 * 1000;
          const timeStatus = getTimeStatus(event.startDateTime, endTime);
          const isOverdue = timeStatus === 'Overdue';
          const isNow = timeStatus === 'Now';

          return (
            <View key={event._id} style={styles.taskItem}>
              <TouchableOpacity
                style={styles.checkButton}
                onPress={() => handleMarkCompleted(event._id)}
                accessibilityLabel={`Mark ${event.title} as completed`}
              >
                <Circle size={24} color={theme.colors.primary} strokeWidth={2} />
              </TouchableOpacity>

              <View style={styles.taskContent}>
                <Text
                  style={[
                    styles.taskTitle,
                    { color: theme.colors.text },
                    isOverdue && { color: theme.colors.destructive },
                  ]}
                  numberOfLines={1}
                >
                  {event.title}
                </Text>
                <View style={styles.taskMeta}>
                  <Clock size={14} color={theme.colors.textSecondary} />
                  <Text style={[styles.taskTime, { color: theme.colors.textSecondary }]}>
                    {formatTime(event.startDateTime)}
                  </Text>
                  <Text
                    style={[
                      styles.taskStatus,
                      {
                        color: isOverdue
                          ? theme.colors.destructive
                          : isNow
                            ? theme.colors.accent
                            : theme.colors.textSecondary,
                      },
                    ]}
                  >
                    • {timeStatus}
                  </Text>
                </View>
              </View>
            </View>
          );
        })}
      </View>

      {userEvents.length === 5 && (
        <TouchableOpacity
          style={[styles.moreButton, { borderTopColor: theme.colors.border }]}
          onPress={() => navigation.navigate('Schedule')}
        >
          <Text style={[styles.moreText, { color: theme.colors.primary }]}>
            +{(todaysAgenda?.length || 0) - 5} more tasks
          </Text>
        </TouchableOpacity>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  emptyCard: {
    flex: 1,
  },
  loadingContainer: {
    padding: 32,
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyIcon: {
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 4,
  },
  emptySubtext: {
    fontSize: 14,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
  },
  viewAllText: {
    fontSize: 14,
    fontWeight: '600',
  },
  taskList: {
    gap: 12,
  },
  taskItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  checkButton: {
    padding: 4,
  },
  taskContent: {
    flex: 1,
  },
  taskTitle: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 4,
  },
  taskMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  taskTime: {
    fontSize: 14,
  },
  taskStatus: {
    fontSize: 14,
    fontWeight: '500',
  },
  moreButton: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    alignItems: 'center',
  },
  moreText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
