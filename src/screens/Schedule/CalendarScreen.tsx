import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Calendar, DateData } from 'react-native-calendars';
import { Header, HeaderIconButton, HeaderActionGroup, useToast } from '@/components/base';
import { EventForm, EventFormData } from '@/components/schedule/EventForm';
import { useTheme } from '@/providers/ThemeProvider';
import { api } from '@convex/_generated/api';
import { Doc } from '@convex/_generated/dataModel';
import { useNavigation } from '@react-navigation/native';
import { useMutation, useQuery } from 'convex/react';
import { Plus } from 'lucide-react-native';

/**
 * Calendar screen for managing one-off events.
 * Shows a month view with event indicators and allows creating/editing one-off events.
 */
export function CalendarScreen(): React.ReactElement {
  const { theme } = useTheme();
  const navigation = useNavigation();
  const { showToast } = useToast();

  // State for current month and form
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [isFormVisible, setIsFormVisible] = useState(false);
  const [editingEvent, setEditingEvent] = useState<Doc<'events'> | null>(null);
  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
  });
  const [lastTapDate, setLastTapDate] = useState<string>('');
  const [lastTapTime, setLastTapTime] = useState<number>(0);

  // Get first and last day of current month
  const monthStart = useMemo(() => {
    const [year, month] = currentMonth.split('-').map(Number);
    const date = new Date(year, month - 1, 1);
    date.setHours(0, 0, 0, 0);
    return date.getTime();
  }, [currentMonth]);

  const monthEnd = useMemo(() => {
    const [year, month] = currentMonth.split('-').map(Number);
    const date = new Date(year, month, 0, 23, 59, 59, 999);
    return date.getTime();
  }, [currentMonth]);

  // Fetch events for the current month
  const monthEvents = useQuery(api.events.getEventsByDateRange, {
    startDate: monthStart,
    endDate: monthEnd,
  });
  const currentCouple = useQuery(api.couples.getCurrentCouple);
  const partnerInfo = useQuery(api.couples.getPartnerInfo);

  // Mutations
  const createEvent = useMutation(api.events.createEvent);
  const updateEvent = useMutation(api.events.updateEvent);

  // Group events by date
  const eventsByDate = useMemo(() => {
    if (!monthEvents) return {};

    const grouped: Record<string, Doc<'events'>[]> = {};
    monthEvents.forEach(event => {
      const date = new Date(event.startDateTime);
      const dateKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
      if (!grouped[dateKey]) grouped[dateKey] = [];
      grouped[dateKey].push(event);
    });

    return grouped;
  }, [monthEvents]);

  // Get today's date string
  const todayStr = useMemo(() => {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  }, []);

  // Generate marked dates for the calendar
  const markedDates = useMemo(() => {
    const marks: any = {};

    // Mark today
    if (eventsByDate[todayStr]) {
      marks[todayStr] = {
        selected: todayStr === selectedDate,
        marked: true,
        selectedColor: theme.colors.primary,
        dotColor: theme.colors.accent,
        today: true,
      };
    } else if (todayStr === selectedDate) {
      marks[todayStr] = {
        selected: true,
        selectedColor: theme.colors.primary,
        today: true,
      };
    }

    // Mark dates with events
    Object.keys(eventsByDate).forEach(dateKey => {
      if (dateKey !== todayStr) {
        const events = eventsByDate[dateKey];
        const hasPersonalEvent = events.some(e => e.owners === partnerInfo?.currentUser.role);
        const hasSharedEvent = events.some(e => e.owners === 'both');

        marks[dateKey] = {
          selected: dateKey === selectedDate,
          marked: true,
          selectedColor: theme.colors.primary,
          dotColor: hasSharedEvent
            ? theme.colors.accent
            : hasPersonalEvent
              ? theme.colors.primary
              : theme.colors.textSecondary,
        };
      }
    });

    // Mark selected date if not already marked
    if (selectedDate && !marks[selectedDate]) {
      marks[selectedDate] = {
        selected: true,
        selectedColor: theme.colors.primary,
      };
    }

    return marks;
  }, [eventsByDate, selectedDate, theme, partnerInfo, todayStr]);

  // Check if user can edit event
  const canEditEvent = (eventOwners: string): boolean => {
    if (!partnerInfo) return false;
    const currentUserRole = partnerInfo.currentUser.role;
    return eventOwners === currentUserRole || eventOwners === 'both';
  };

  // Handle date selection with double-tap detection
  const handleDatePress = (date: DateData) => {
    const now = Date.now();
    const doubleTapDelay = 300; // milliseconds

    if (lastTapDate === date.dateString && now - lastTapTime < doubleTapDelay) {
      // Double tap detected - open create event form
      setSelectedDate(date.dateString);
      setEditingEvent(null);
      setIsFormVisible(true);
      // Reset double tap detection
      setLastTapDate('');
      setLastTapTime(0);
    } else {
      // Single tap - just select the date
      setSelectedDate(date.dateString);
      setLastTapDate(date.dateString);
      setLastTapTime(now);
    }
  };

  // Handle event press
  const handleEventPress = (event: Doc<'events'>) => {
    if (canEditEvent(event.owners)) {
      setEditingEvent(event);
      setIsFormVisible(true);
    } else {
      showToast('You can only edit your own events or shared events', 'info');
    }
  };

  // Handle form submission
  const handleFormSubmit = async (eventData: EventFormData) => {
    try {
      if (editingEvent) {
        await updateEvent({
          eventId: editingEvent._id,
          ...eventData,
        });
        showToast('Event updated!', 'success');
      } else {
        // If we have a selected date, use it
        if (selectedDate) {
          const [year, month, day] = selectedDate.split('-').map(Number);
          const eventDate = new Date(year, month - 1, day, 9, 0, 0, 0); // Default to 9 AM
          eventData.startDateTime = eventDate.getTime();
        }

        await createEvent(eventData);
        showToast('Event created!', 'success');
      }

      setIsFormVisible(false);
      setSelectedDate('');
      setEditingEvent(null);
    } catch (error) {
      console.error('Error saving event:', error);
      showToast('Failed to save event', 'error');
    }
  };

  // Handle month change
  const handleMonthChange = (date: DateData) => {
    setCurrentMonth(date.dateString);
  };

  // Render header actions
  const renderHeaderActions = () => (
    <HeaderActionGroup>
      <HeaderIconButton
        icon={Plus}
        onPress={() => {
          const today = new Date();
          const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
          setSelectedDate(todayStr);
          setEditingEvent(null);
          setIsFormVisible(true);
        }}
        accessibilityLabel="Create new event"
      />
    </HeaderActionGroup>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Header
        onBackPress={() => navigation.goBack()}
        rightAction={renderHeaderActions()}
        seedCount={currentCouple?.seeds || 0}
        bloomCount={currentCouple?.blooms || 0}
      />

      {/* Calendar */}
      <ScrollView style={styles.calendarContainer} showsVerticalScrollIndicator={false}>
        <Calendar
          current={currentMonth}
          markedDates={markedDates}
          onDayPress={handleDatePress}
          onMonthChange={handleMonthChange}
          markingType="dot"
          theme={{
            backgroundColor: theme.colors.background,
            calendarBackground: theme.colors.background,
            textSectionTitleColor: theme.colors.textSecondary,
            selectedDayBackgroundColor: theme.colors.primary,
            selectedDayTextColor: theme.colors.background,
            todayTextColor: theme.colors.primary,
            dayTextColor: theme.colors.text,
            textDisabledColor: theme.colors.textSecondary + '60',
            dotColor: theme.colors.accent,
            selectedDotColor: theme.colors.background,
            arrowColor: theme.colors.primary,
            monthTextColor: theme.colors.text,
            indicatorColor: theme.colors.primary,
            textDayFontSize: theme.typography.fontSize.md,
            textMonthFontSize: theme.typography.fontSize.xl,
            textDayHeaderFontSize: theme.typography.fontSize.sm,
          }}
          style={{
            borderRadius: 12,
            overflow: 'hidden',
            backgroundColor: theme.colors.surface,
            margin: 16,
          }}
        />

        {/* Selected date events or default view */}
        {selectedDate ? (
          <View style={[styles.selectedDateEvents, { backgroundColor: theme.colors.surface }]}>
            <Text
              style={[
                styles.selectedDateTitle,
                {
                  color: theme.colors.text,
                  fontSize: theme.typography.fontSize.lg,
                  fontWeight: theme.typography.fontWeight.semibold,
                },
              ]}
            >
              {new Date(selectedDate).toLocaleDateString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </Text>
            {eventsByDate[selectedDate] && eventsByDate[selectedDate].length > 0 ? (
              eventsByDate[selectedDate].map(event => (
                <TouchableOpacity
                  key={event._id}
                  style={[styles.eventItem, { backgroundColor: theme.colors.background }]}
                  onPress={() => handleEventPress(event)}
                >
                  <Text style={[styles.eventTime, { color: theme.colors.textSecondary }]}>
                    {new Date(event.startDateTime).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </Text>
                  <Text style={[styles.eventTitle, { color: theme.colors.text }]}>
                    {event.title}
                  </Text>
                </TouchableOpacity>
              ))
            ) : (
              <View style={styles.noEventsContainer}>
                <Text style={[styles.noEventsEmoji]}>📅</Text>
                <Text
                  style={[
                    styles.noEventsText,
                    {
                      color: theme.colors.textSecondary,
                      fontSize: theme.typography.fontSize.md,
                    },
                  ]}
                >
                  No events scheduled
                </Text>
                <TouchableOpacity
                  style={[
                    styles.createEventButton,
                    {
                      backgroundColor: theme.colors.primary,
                      borderRadius: theme.borderRadius.md,
                    },
                  ]}
                  onPress={() => {
                    setEditingEvent(null);
                    setIsFormVisible(true);
                  }}
                >
                  <Text
                    style={[
                      styles.createEventButtonText,
                      {
                        color: theme.colors.background,
                        fontSize: theme.typography.fontSize.md,
                        fontWeight: theme.typography.fontWeight.medium,
                      },
                    ]}
                  >
                    Create Event
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        ) : (
          /* Default view when no date is selected */
          <View style={[styles.defaultView, { backgroundColor: theme.colors.surface }]}>
            <Text style={styles.defaultEmoji}>🗓️</Text>
            <Text
              style={[
                styles.defaultTitle,
                {
                  color: theme.colors.text,
                  fontSize: theme.typography.fontSize.md,
                  fontWeight: theme.typography.fontWeight.semibold,
                },
              ]}
            >
              Welcome to Your Calendar
            </Text>
            <Text
              style={[
                styles.defaultSubtitle,
                {
                  color: theme.colors.textSecondary,
                  fontSize: theme.typography.fontSize.sm,
                },
              ]}
            >
              Tap a date to view events
            </Text>
            <Text
              style={[
                styles.defaultHint,
                {
                  color: theme.colors.textSecondary,
                  fontSize: theme.typography.fontSize.xs,
                },
              ]}
            >
              Double-tap to create an event
            </Text>

            {/* Quick stats */}
            {monthEvents && monthEvents.length > 0 && (
              <View style={styles.statsContainer}>
                <View style={[styles.statItem, { borderColor: theme.colors.border }]}>
                  <Text
                    style={[
                      styles.statNumber,
                      {
                        color: theme.colors.primary,
                        fontSize: theme.typography.fontSize.lg,
                        fontWeight: theme.typography.fontWeight.bold,
                      },
                    ]}
                  >
                    {eventsByDate[todayStr]?.length || 0}
                  </Text>
                  <Text
                    style={[
                      styles.statLabel,
                      {
                        color: theme.colors.textSecondary,
                        fontSize: theme.typography.fontSize.sm,
                      },
                    ]}
                  >
                    Events today
                  </Text>
                </View>

                <View style={[styles.statItem, { borderColor: theme.colors.border }]}>
                  <Text
                    style={[
                      styles.statNumber,
                      {
                        color: theme.colors.accent,
                        fontSize: theme.typography.fontSize.lg,
                        fontWeight: theme.typography.fontWeight.bold,
                      },
                    ]}
                  >
                    {monthEvents.length}
                  </Text>
                  <Text
                    style={[
                      styles.statLabel,
                      {
                        color: theme.colors.textSecondary,
                        fontSize: theme.typography.fontSize.sm,
                      },
                    ]}
                  >
                    Total this month
                  </Text>
                </View>
              </View>
            )}
          </View>
        )}
      </ScrollView>

      <EventForm
        visible={isFormVisible}
        onClose={() => {
          setIsFormVisible(false);
          setSelectedDate('');
          setEditingEvent(null);
        }}
        onSubmit={handleFormSubmit}
        initialData={
          editingEvent ||
          (selectedDate
            ? {
                startDateTime: new Date(selectedDate).getTime(),
              }
            : undefined)
        }
        mode={editingEvent ? 'edit' : 'create'}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  calendarContainer: {
    flex: 1,
  },
  selectedDateEvents: {
    margin: 16,
    padding: 16,
    borderRadius: 12,
  },
  selectedDateTitle: {
    marginBottom: 12,
  },
  eventItem: {
    flexDirection: 'row',
    padding: 8,
    borderRadius: 8,
    marginBottom: 8,
    gap: 8,
  },
  eventTime: {
    fontSize: 14,
  },
  eventTitle: {
    flex: 1,
    fontSize: 14,
  },
  noEventsContainer: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  noEventsEmoji: {
    fontSize: 48,
    marginBottom: 12,
  },
  noEventsText: {
    marginBottom: 16,
    textAlign: 'center',
  },
  createEventButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  createEventButtonText: {
    textAlign: 'center',
  },
  defaultView: {
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 8,
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
  },
  defaultEmoji: {
    fontSize: 48,
    marginBottom: 12,
  },
  defaultTitle: {
    marginBottom: 6,
    textAlign: 'center',
    paddingHorizontal: 10,
  },
  defaultSubtitle: {
    marginBottom: 4,
    textAlign: 'center',
    paddingHorizontal: 10,
  },
  defaultHint: {
    marginBottom: 16,
    textAlign: 'center',
    fontStyle: 'italic',
    paddingHorizontal: 10,
  },
  statsContainer: {
    flexDirection: 'row',
    marginTop: 12,
    gap: 12,
    width: '100%',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
  },
  statNumber: {
    marginBottom: 4,
  },
  statLabel: {
    textAlign: 'center',
    fontSize: 12,
  },
});
