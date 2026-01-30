import {
  Button,
  Header,
  HeaderTextButton,
  HeaderIconButton,
  HeaderActionGroup,
  useToast,
} from '@/components/base';
import { EventListItem } from '@/components/schedule/EventListItem';
import { useTheme } from '@/providers/ThemeProvider';
import { useSafeAreaPadding } from '@/hooks/useSafeAreaPadding';
import { api } from '@convex/_generated/api';
import { Doc } from '@convex/_generated/dataModel';
import { LegendList } from '@legendapp/list';
import { useNavigation } from '@react-navigation/native';
import { useMutation, useQuery } from 'convex/react';
import { CalendarDays } from 'lucide-react-native';
import React, { useLayoutEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

/**
 * Schedule screen showing today's agenda in chronological order.
 * Features "Edit Timetable" button and event completion functionality.
 */
export function ScheduleScreen(): React.ReactElement {
  const { theme } = useTheme();
  const navigation = useNavigation();
  const { showToast } = useToast();
  const safeArea = useSafeAreaPadding();
  const [showPartnerEvents, setShowPartnerEvents] = useState(false);

  // Fetch today's complete agenda (weekly patterns + one-off events) - always load all events
  const allEvents = useQuery(api.events.getTodaysAgenda);
  const userProfile = useQuery(api.users.getCurrentUser);
  const couple = useQuery(api.couples.getCurrentCouple);
  const markCompleted = useMutation(api.events.markEventCompleted);
  const markWeeklyCompleted = useMutation(api.events.markWeeklyEventCompleted);

  // Determine user's role in the couple
  const userRole =
    userProfile && couple
      ? couple.partnerAId === userProfile._id
        ? 'partnerA'
        : 'partnerB'
      : undefined;

  // Filter events client-side based on partner events toggle
  const filteredEvents = useMemo(() => {
    if (!allEvents || !userRole) return allEvents;

    if (showPartnerEvents) {
      // Show all events when toggle is on
      return allEvents;
    } else {
      // Show only user's own events + shared events when toggle is off
      return allEvents.filter(event => event.owners === userRole || event.owners === 'both');
    }
  }, [allEvents, userRole, showPartnerEvents]);

  // Create list data with Add/Edit button at top and toggle button as footer item
  const listData = useMemo(() => {
    const events = filteredEvents || [];
    return [
      ...events,
      {
        _id: 'partner-toggle',
        isToggleItem: true,
      },
    ];
  }, [filteredEvents]);

  // Set up header
  useLayoutEffect(() => {
    navigation.setOptions({
      headerShown: false,
    });
  }, [navigation]);

  // Handle marking event as completed
  const handleMarkCompleted = async (eventId: string) => {
    try {
      // Check if this is a weekly pattern or one-off event
      if (eventId.startsWith('weekly_')) {
        // Extract the real weekly event ID from the temporary ID
        const weeklyEventId = eventId.replace('weekly_', '') as Doc<'weeklyEvents'>['_id'];
        await markWeeklyCompleted({ weeklyEventId });
        // Note: We can't know if seeds were awarded due to daily cap without another query
        // For better UX, we could add a query to check daily completion count
        showToast('Task completed! 🌱', 'success', {
          icon: '🌱',
          duration: 3000,
        });
      } else {
        await markCompleted({ eventId: eventId as Doc<'events'>['_id'] });
        showToast('Event completed! 🌱', 'success', {
          icon: '🌱',
          duration: 3000,
        });
      }
    } catch (error) {
      console.error('Error marking event completed:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to complete event';
      showToast(errorMessage, 'error');
    }
  };

  // Render event item (handles both weekly patterns and one-off events, plus buttons)
  const renderEventItem = ({ item }: { item: any }) => {
    // Special case for toggle button
    if (item.isToggleItem) {
      return (
        <View style={[styles.toggleItem, { marginTop: theme.spacing.md }]}>
          <Button
            title={showPartnerEvents ? 'Hide Partner Events' : 'Show Partner Events'}
            onPress={() => setShowPartnerEvents(!showPartnerEvents)}
            variant="secondary"
            size="sm"
            accessibilityLabel={
              showPartnerEvents ? "Hide partner's events" : "Show partner's events"
            }
            accessibilityHint="Toggle visibility of your partner's personal events"
          />
        </View>
      );
    }

    // Regular event item
    return <EventListItem event={item} onMarkCompleted={handleMarkCompleted} userRole={userRole} />;
  };

  // Loading state
  if (allEvents === undefined) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <Header
          showBackButton={false}
          seedCount={couple?.seeds || 0}
          bloomCount={couple?.blooms || 0}
          rightAction={
            <HeaderActionGroup>
              <HeaderIconButton
                icon={CalendarDays}
                onPress={() => navigation.navigate('Calendar' as never)}
                accessibilityLabel="View calendar"
              />
              <HeaderTextButton
                text="Timetable"
                onPress={() => navigation.navigate('WeeklyTimetable' as never)}
              />
            </HeaderActionGroup>
          }
        />
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} testID="loading-indicator" />
          <Text
            style={[
              styles.loadingText,
              {
                color: theme.colors.textSecondary,
                fontSize: theme.typography.fontSize.md,
                marginTop: theme.spacing.md,
              },
            ]}
          >
            Loading events...
          </Text>
        </View>
      </View>
    );
  }

  // Error state (empty array means no events)
  if (allEvents === null) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <Header
          showBackButton={false}
          seedCount={couple?.seeds || 0}
          bloomCount={couple?.blooms || 0}
          rightAction={
            <HeaderActionGroup>
              <HeaderIconButton
                icon={CalendarDays}
                onPress={() => navigation.navigate('Calendar' as never)}
                accessibilityLabel="View calendar"
              />
              <HeaderTextButton
                text="Timetable"
                onPress={() => navigation.navigate('WeeklyTimetable' as never)}
              />
            </HeaderActionGroup>
          }
        />
        <View style={styles.centerContainer}>
          <Text
            style={[
              styles.errorText,
              {
                color: theme.colors.destructive,
                fontSize: theme.typography.fontSize.md,
                textAlign: 'center',
              },
            ]}
          >
            Unable to load events
          </Text>
        </View>
      </View>
    );
  }

  // Empty state - check if filtered events are empty
  if (filteredEvents && filteredEvents.length === 0) {
    const hasAnyEvents = allEvents && allEvents.length > 0;
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <Header
          showBackButton={false}
          seedCount={couple?.seeds || 0}
          bloomCount={couple?.blooms || 0}
          rightAction={
            <HeaderActionGroup>
              <HeaderIconButton
                icon={CalendarDays}
                onPress={() => navigation.navigate('Calendar' as never)}
                accessibilityLabel="View calendar"
              />
              <HeaderTextButton
                text="Timetable"
                onPress={() => navigation.navigate('WeeklyTimetable' as never)}
              />
            </HeaderActionGroup>
          }
        />
        <View style={styles.centerContainer}>
          <Text style={styles.emptyIcon}>🌸</Text>
          <Text
            style={[
              styles.emptyTitle,
              {
                color: theme.colors.text,
                fontSize: theme.typography.fontSize.lg,
                fontWeight: theme.typography.fontWeight.semibold,
                marginBottom: theme.spacing.xs,
              },
            ]}
          >
            {hasAnyEvents && !showPartnerEvents
              ? 'No personal events scheduled for today'
              : 'No events scheduled for today'}
          </Text>
          <Text
            style={[
              styles.emptySubtitle,
              {
                color: theme.colors.textSecondary,
                fontSize: theme.typography.fontSize.md,
                textAlign: 'center',
              },
            ]}
          >
            {hasAnyEvents && !showPartnerEvents
              ? 'Try showing partner events or create some events in the weekly timetable!'
              : 'Enjoy your free time or create some events in the weekly timetable!'}
          </Text>

          {/* Show toggle button even in empty state if there are any events */}
          {hasAnyEvents && (
            <View style={[styles.emptyToggle, { marginTop: theme.spacing.lg }]}>
              <Button
                title={showPartnerEvents ? 'Hide Partner Events' : 'Show Partner Events'}
                onPress={() => setShowPartnerEvents(!showPartnerEvents)}
                variant="secondary"
                size="sm"
                accessibilityLabel={
                  showPartnerEvents ? "Hide partner's events" : "Show partner's events"
                }
                accessibilityHint="Toggle visibility of your partner's personal events"
              />
            </View>
          )}
        </View>
      </View>
    );
  }

  // Main content with events list (including toggle as footer)
  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Header
        showBackButton={false}
        seedCount={couple?.seeds || 0}
        bloomCount={couple?.blooms || 0}
        rightAction={
          <HeaderActionGroup>
            <HeaderIconButton
              icon={CalendarDays}
              onPress={() => navigation.navigate('Calendar' as never)}
              accessibilityLabel="View calendar"
            />
            <HeaderTextButton
              text="Timetable"
              onPress={() => navigation.navigate('WeeklyTimetable' as never)}
            />
          </HeaderActionGroup>
        }
      />
      <LegendList
        data={listData}
        renderItem={renderEventItem}
        keyExtractor={(item: any) => item._id}
        style={styles.list}
        contentContainerStyle={[
          styles.listContent,
          {
            padding: theme.spacing.md,
            paddingBottom: safeArea.bottom + theme.spacing.md,
          },
        ]}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  loadingText: {
    textAlign: 'center',
  },
  errorText: {
    textAlign: 'center',
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyTitle: {
    textAlign: 'center',
  },
  emptySubtitle: {
    textAlign: 'center',
    lineHeight: 22,
  },
  list: {
    flex: 1,
  },
  listContent: {
    // paddingBottom handled dynamically with safe area
  },
  toggleItem: {
    alignItems: 'center',
  },
  emptyToggle: {
    alignItems: 'center',
  },
  addEditHeader: {
    paddingBottom: 8,
  },
  headerTitle: {
    textAlign: 'center',
  },
  addEditButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    gap: 8,
  },
  addEditButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
});
