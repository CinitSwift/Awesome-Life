import { Doc, Id } from '@convex/_generated/dataModel';

/**
 * Unified event type that can represent both weekly pattern instances and one-off events
 * Used for displaying both types of events in the weekly timetable grid
 */
export interface AgendaEvent {
  /** Unique identifier - can be real ID for one-off events or virtual ID for weekly instances */
  _id: string | Id<'events'>;
  /** Creation time of the record */
  _creationTime: number;
  /** The couple this event belongs to */
  coupleId: Id<'couples'>;
  /** Event title */
  title: string;
  /** Optional notes */
  notes?: string;
  /** Event category ID */
  categoryId: Id<'categories'>;
  /** Who owns this event */
  owners: 'partnerA' | 'partnerB' | 'both';
  /** Start date and time as timestamp */
  startDateTime: number;
  /** Duration in minutes */
  duration: number;
  /** Reference to weekly pattern if this is an instance or override */
  weeklyEventId?: Id<'weeklyEvents'>;
  /** Current status of the event */
  status: 'pending' | 'completed' | 'cancelled';
  /** When the event was completed */
  completedAt?: number;
  /** When the event was created */
  createdAt: number;
  /** Flag to distinguish between weekly pattern instances and one-off events */
  isFromWeeklyPattern: boolean;
}

/**
 * Type guard to check if an event is a one-off event from the database
 */
export function isOneOffEvent(event: AgendaEvent): event is AgendaEvent & { _id: Id<'events'> } {
  return !event.isFromWeeklyPattern && typeof event._id !== 'string';
}

/**
 * Type guard to check if an event is a weekly pattern instance
 */
export function isWeeklyPatternInstance(event: AgendaEvent): boolean {
  return event.isFromWeeklyPattern;
}

/**
 * Convert a Doc<'events'> to AgendaEvent
 */
export function eventToAgendaEvent(event: Doc<'events'>): AgendaEvent {
  return {
    ...event,
    isFromWeeklyPattern: false,
  };
}

/**
 * Convert a Doc<'weeklyEvents'> to AgendaEvent instances for a specific date
 */
export function weeklyEventToAgendaEvent(
  weeklyEvent: Doc<'weeklyEvents'>,
  date: Date,
  isCompleted: boolean = false,
  completedAt?: number
): AgendaEvent {
  const [hours, minutes] = weeklyEvent.startTime.split(':').map(Number);
  const eventDateTime = new Date(date);
  eventDateTime.setHours(hours, minutes, 0, 0);

  return {
    _id: `${weeklyEvent._id}_${date.toISOString().split('T')[0]}`,
    _creationTime: weeklyEvent._creationTime,
    coupleId: weeklyEvent.coupleId,
    title: weeklyEvent.title,
    notes: weeklyEvent.notes,
    categoryId: weeklyEvent.categoryId,
    owners: weeklyEvent.owners,
    startDateTime: eventDateTime.getTime(),
    duration: weeklyEvent.duration,
    weeklyEventId: weeklyEvent._id,
    status: isCompleted ? 'completed' : 'pending',
    completedAt,
    createdAt: weeklyEvent.createdAt,
    isFromWeeklyPattern: true,
  };
}
