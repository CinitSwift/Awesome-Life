import { useTheme } from '@/providers/ThemeProvider';
import { Doc } from '@convex/_generated/dataModel';
import React, { useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View, Dimensions } from 'react-native';
import { TimetableHeader } from './TimetableHeader';
import { TimetableTimeColumn } from './TimetableTimeColumn';
import { TimetableEventBlock } from './TimetableEventBlock';
import { TimetableEmptyCell } from './TimetableEmptyCell';
import { CurrentTimeIndicator } from './CurrentTimeIndicator';
import { calculateEventLayouts, EventLayout } from '../utils/overlapDetection';

/**
 * @interface TimetableGridProps
 * @prop {Doc<'weeklyEvents'>[]} events - Array of weekly events to display
 * @prop {boolean} showPartnerEvents - Whether to show partner's events
 * @prop {(day: number, time: string) => void} onEmptyCellPress - Handler for empty cell press
 * @prop {(event: Doc<'weeklyEvents'>) => void} onEventPress - Handler for event press
 * @prop {string | undefined} userRole - Current user's role (partnerA/partnerB)
 */
interface TimetableGridProps {
  events: Doc<'weeklyEvents'>[];
  showPartnerEvents: boolean;
  onEmptyCellPress: (day: number, time: string) => void;
  onEventPress: (event: Doc<'weeklyEvents'>) => void;
  userRole: string | undefined;
}

/**
 * Main grid component for the weekly timetable view.
 * Displays a 7-day x 48-timeslot grid with events positioned accordingly.
 * @param {TimetableGridProps} props - Component props
 * @returns {React.ReactElement} The timetable grid
 */
export function TimetableGrid({
  events,
  showPartnerEvents,
  onEmptyCellPress,
  onEventPress,
  userRole,
}: TimetableGridProps): React.ReactElement {
  const { theme } = useTheme();
  const horizontalScrollRef = useRef<ScrollView>(null);
  const verticalScrollRef = useRef<ScrollView>(null);
  const mainHorizontalScrollRef = useRef<ScrollView>(null);
  const mainVerticalScrollRef = useRef<ScrollView>(null);
  const [currentTime] = useState(new Date());
  const [isAutoScrolling, setIsAutoScrolling] = useState(true);

  // Constants for grid layout
  const TIME_COLUMN_WIDTH = 60;
  const DAY_COLUMN_WIDTH = Math.max(100, (Dimensions.get('window').width - TIME_COLUMN_WIDTH) / 3);
  const TIME_SLOT_HEIGHT = 35;
  const HEADER_HEIGHT = 50;

  // Generate time slots for 24 hours (48 half-hour slots)
  const timeSlots = useMemo(() => {
    const slots = [];
    for (let hour = 0; hour < 24; hour++) {
      for (let minute = 0; minute < 60; minute += 30) {
        const time = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
        slots.push(time);
      }
    }
    return slots;
  }, []);

  // Days of the week
  const daysOfWeek = useMemo(
    () => [
      { number: 1, name: 'Mon', fullName: 'Monday' },
      { number: 2, name: 'Tue', fullName: 'Tuesday' },
      { number: 3, name: 'Wed', fullName: 'Wednesday' },
      { number: 4, name: 'Thu', fullName: 'Thursday' },
      { number: 5, name: 'Fri', fullName: 'Friday' },
      { number: 6, name: 'Sat', fullName: 'Saturday' },
      { number: 7, name: 'Sun', fullName: 'Sunday' },
    ],
    []
  );

  // Get current day of week (1-7, where 1 is Monday)
  const getCurrentDayOfWeek = () => {
    const day = new Date().getDay();
    return day === 0 ? 7 : day; // Convert Sunday (0) to 7
  };

  const currentDayOfWeek = getCurrentDayOfWeek();

  // Filter events based on showPartnerEvents setting
  const filteredEvents = useMemo(() => {
    if (!userRole || showPartnerEvents) return events;

    return events.filter(event => event.owners === userRole || event.owners === 'both');
  }, [events, showPartnerEvents, userRole]);

  // Organize events by day and calculate layouts
  const eventsByDay = useMemo(() => {
    const byDay: Record<number, Doc<'weeklyEvents'>[]> = {};

    // Initialize empty arrays for each day
    for (let day = 1; day <= 7; day++) {
      byDay[day] = [];
    }

    // Group filtered events by day
    for (const event of filteredEvents) {
      for (const day of event.daysOfWeek) {
        if (!byDay[day]) byDay[day] = [];
        byDay[day].push(event);
      }
    }

    // Calculate layouts for each day
    const layoutsByDay: Record<number, EventLayout[]> = {};
    for (const [day, dayEvents] of Object.entries(byDay)) {
      layoutsByDay[Number(day)] = calculateEventLayouts(dayEvents);
    }

    return layoutsByDay;
  }, [filteredEvents]);

  // Check if a time slot is the current time
  const isCurrentTimeSlot = (time: string): boolean => {
    const now = new Date();
    const [slotHour, slotMinute] = time.split(':').map(Number);
    const currentHour = now.getHours();
    const currentMinute = now.getMinutes();

    // Check if current time falls within this 30-minute slot
    const slotStart = slotHour * 60 + slotMinute;
    const slotEnd = slotStart + 30;
    const currentTotal = currentHour * 60 + currentMinute;

    return currentTotal >= slotStart && currentTotal < slotEnd;
  };

  // Auto-scroll to current time and day on mount
  React.useEffect(() => {
    // Vertical scroll to current time
    const currentHour = currentTime.getHours();
    const currentMinute = currentTime.getMinutes();
    // Calculate the exact slot: each hour has 2 slots (0-30min and 30-60min)
    const currentSlot = currentHour * 2 + (currentMinute >= 30 ? 1 : 0);
    // Scroll to show some context above current time (subtract 2 slots = 1 hour)
    const scrollToY = Math.max(0, (currentSlot - 2) * TIME_SLOT_HEIGHT);

    // Horizontal scroll to current day
    // Calculate position to center the current day if possible
    const screenWidth = Dimensions.get('window').width;
    const availableWidth = screenWidth - TIME_COLUMN_WIDTH;
    const scrollToX = Math.max(
      0,
      (currentDayOfWeek - 1) * DAY_COLUMN_WIDTH - availableWidth / 2 + DAY_COLUMN_WIDTH / 2
    );

    setTimeout(() => {
      setIsAutoScrolling(true);
      // Scroll both directions
      verticalScrollRef.current?.scrollTo({ y: scrollToY, animated: true });
      mainVerticalScrollRef.current?.scrollTo({ y: scrollToY, animated: true });
      horizontalScrollRef.current?.scrollTo({ x: scrollToX, animated: true });
      mainHorizontalScrollRef.current?.scrollTo({ x: scrollToX, animated: true });

      // Re-enable syncing after auto-scroll completes
      setTimeout(() => {
        setIsAutoScrolling(false);
      }, 1000);
    }, 100);
  }, [currentTime, currentDayOfWeek]);

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Fixed header with day columns */}
      <View style={[styles.header, { height: HEADER_HEIGHT }]}>
        {/* Empty corner cell */}
        <View
          style={[
            styles.cornerCell,
            {
              width: TIME_COLUMN_WIDTH,
              backgroundColor: theme.colors.surface,
              borderRightWidth: 1,
              borderBottomWidth: 1,
              borderColor: theme.colors.border,
            },
          ]}
        />

        {/* Day headers */}
        <ScrollView
          ref={horizontalScrollRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={16}
          style={styles.dayHeaderScroll}
        >
          {daysOfWeek.map(day => (
            <TimetableHeader
              key={day.number}
              dayNumber={day.number}
              dayName={day.name}
              fullDayName={day.fullName}
              isToday={day.number === currentDayOfWeek}
              width={DAY_COLUMN_WIDTH}
            />
          ))}
        </ScrollView>
      </View>

      {/* Main grid area */}
      <View style={styles.gridContainer}>
        {/* Fixed time column */}
        <View style={[styles.timeColumn, { width: TIME_COLUMN_WIDTH }]}>
          <ScrollView
            ref={verticalScrollRef}
            showsVerticalScrollIndicator={false}
            scrollEventThrottle={16}
            onScroll={e => {
              // Sync main grid scroll with time column only when not auto-scrolling
              if (!isAutoScrolling) {
                mainVerticalScrollRef.current?.scrollTo({
                  y: e.nativeEvent.contentOffset.y,
                  animated: false,
                });
              }
            }}
          >
            {timeSlots.map((time, index) => (
              <TimetableTimeColumn
                key={time}
                time={time}
                height={TIME_SLOT_HEIGHT}
                isHour={index % 2 === 0} // Every other slot is a full hour
                isCurrentTime={isCurrentTimeSlot(time)}
                timeFormat="12h"
              />
            ))}
          </ScrollView>
        </View>

        {/* Scrollable grid cells */}
        <ScrollView
          ref={mainHorizontalScrollRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={e => {
            // Sync horizontal scroll with header only when not auto-scrolling
            if (!isAutoScrolling) {
              horizontalScrollRef.current?.scrollTo({
                x: e.nativeEvent.contentOffset.x,
                animated: false,
              });
            }
          }}
        >
          <ScrollView
            ref={mainVerticalScrollRef}
            showsVerticalScrollIndicator={false}
            scrollEventThrottle={16}
            onScroll={e => {
              // Sync vertical scroll with time column only when not auto-scrolling
              if (!isAutoScrolling) {
                verticalScrollRef.current?.scrollTo({
                  y: e.nativeEvent.contentOffset.y,
                  animated: false,
                });
              }
            }}
          >
            <View style={styles.gridContent}>
              {daysOfWeek.map(day => (
                <View key={day.number} style={[styles.dayColumn, { width: DAY_COLUMN_WIDTH }]}>
                  {/* Render empty cells for the entire day */}
                  {timeSlots.map(time => (
                    <TimetableEmptyCell
                      key={`${day.number}-${time}`}
                      day={day.number}
                      time={time}
                      height={TIME_SLOT_HEIGHT}
                      onPress={() => onEmptyCellPress(day.number, time)}
                      isCurrentTime={day.number === currentDayOfWeek && isCurrentTimeSlot(time)}
                    />
                  ))}

                  {/* Render events for this day */}
                  <View style={styles.eventsContainer}>
                    {eventsByDay[day.number]?.map(layout => (
                      <TimetableEventBlock
                        key={layout.event._id}
                        layout={layout}
                        timeSlotHeight={TIME_SLOT_HEIGHT}
                        canEdit={layout.event.owners === userRole || layout.event.owners === 'both'}
                        userRole={userRole}
                        onPress={() => onEventPress(layout.event)}
                      />
                    ))}

                    {/* Current time indicator for today */}
                    {day.number === currentDayOfWeek && (
                      <CurrentTimeIndicator
                        timeSlotHeight={TIME_SLOT_HEIGHT}
                        width={DAY_COLUMN_WIDTH}
                      />
                    )}
                  </View>
                </View>
              ))}
            </View>
          </ScrollView>
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
  },
  cornerCell: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  dayHeaderScroll: {
    flex: 1,
  },
  dayHeader: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  gridContainer: {
    flex: 1,
    flexDirection: 'row',
  },
  timeColumn: {
    // Fixed time column styles
  },
  timeSlot: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  gridContent: {
    flexDirection: 'row',
  },
  dayColumn: {
    position: 'relative',
  },
  gridCell: {
    // Individual grid cell
  },
  eventsContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
});
