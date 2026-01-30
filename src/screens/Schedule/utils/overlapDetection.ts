import { Doc } from '@convex/_generated/dataModel';

/**
 * Event with computed time boundaries for overlap detection
 */
export interface EventWithBounds {
  event: Doc<'weeklyEvents'>;
  startMinutes: number;
  endMinutes: number;
  column?: number;
  columnSpan?: number;
}

/**
 * Layout information for positioning an event in the grid
 */
export interface EventLayout {
  event: Doc<'weeklyEvents'>;
  column: number; // 0-based column index within overlap group
  columnSpan: number; // Number of columns this event can span
  totalColumns: number; // Total columns in this overlap group
  widthPercent: number; // Width as percentage of cell
  leftPercent: number; // Left offset as percentage
}

/**
 * Converts time string to minutes since midnight
 * @param {string} time - Time in "HH:MM" format
 * @returns {number} Minutes since midnight
 */
export function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

/**
 * Checks if two events overlap in time
 * @param {EventWithBounds} a - First event
 * @param {EventWithBounds} b - Second event
 * @returns {boolean} True if events overlap
 */
function eventsOverlap(a: EventWithBounds, b: EventWithBounds): boolean {
  return a.startMinutes < b.endMinutes && b.startMinutes < a.endMinutes;
}

/**
 * Groups overlapping events together
 * @param {EventWithBounds[]} events - Events sorted by start time
 * @returns {EventWithBounds[][]} Groups of overlapping events
 */
function groupOverlappingEvents(events: EventWithBounds[]): EventWithBounds[][] {
  const groups: EventWithBounds[][] = [];

  for (const event of events) {
    let addedToGroup = false;

    // Try to add to existing group
    for (const group of groups) {
      // Check if event overlaps with any event in the group
      if (group.some(groupEvent => eventsOverlap(event, groupEvent))) {
        group.push(event);
        addedToGroup = true;
        break;
      }
    }

    // Create new group if no overlap found
    if (!addedToGroup) {
      groups.push([event]);
    }
  }

  return groups;
}

/**
 * Assigns columns to events within an overlap group to minimize visual conflicts
 * @param {EventWithBounds[]} group - Group of overlapping events
 * @returns {void} Modifies events in place with column assignments
 */
function assignColumns(group: EventWithBounds[]): void {
  // Sort by start time, then by duration (longer events first)
  group.sort((a, b) => {
    if (a.startMinutes !== b.startMinutes) {
      return a.startMinutes - b.startMinutes;
    }
    return b.endMinutes - b.startMinutes - (a.endMinutes - a.startMinutes);
  });

  // Track occupied time ranges for each column
  const columns: { start: number; end: number }[][] = [];

  for (const event of group) {
    // Find first available column
    let columnIndex = 0;
    let placed = false;

    while (!placed) {
      if (!columns[columnIndex]) {
        columns[columnIndex] = [];
      }

      // Check if this column is available for this time range
      const canPlace = !columns[columnIndex].some(
        range => range.start < event.endMinutes && event.startMinutes < range.end
      );

      if (canPlace) {
        columns[columnIndex].push({
          start: event.startMinutes,
          end: event.endMinutes,
        });
        event.column = columnIndex;
        placed = true;
      } else {
        columnIndex++;
      }
    }
  }

  // Calculate column spans (how many columns each event can expand into)
  const totalColumns = columns.length;
  for (const event of group) {
    // Find how many consecutive columns this event can span
    let span = 1;
    const currentCol = event.column!;

    for (let col = currentCol + 1; col < totalColumns; col++) {
      const canExpand = !columns[col].some(
        range => range.start < event.endMinutes && event.startMinutes < range.end
      );
      if (canExpand) {
        span++;
      } else {
        break;
      }
    }

    event.columnSpan = span;
  }
}

/**
 * Calculates layout positions for events on a specific day
 * @param {Doc<'weeklyEvents'>[]} events - Events for a specific day
 * @returns {EventLayout[]} Layout information for each event
 */
export function calculateEventLayouts(events: Doc<'weeklyEvents'>[]): EventLayout[] {
  if (events.length === 0) return [];

  // Convert events to bounds format
  const eventsWithBounds: EventWithBounds[] = events.map(event => ({
    event,
    startMinutes: timeToMinutes(event.startTime),
    endMinutes: timeToMinutes(event.startTime) + event.duration,
  }));

  // Sort by start time
  eventsWithBounds.sort((a, b) => a.startMinutes - b.startMinutes);

  // Group overlapping events
  const groups = groupOverlappingEvents(eventsWithBounds);

  // Calculate layouts for each group
  const layouts: EventLayout[] = [];

  for (const group of groups) {
    // Assign columns within the group
    assignColumns(group);

    // Calculate the total columns needed
    const totalColumns = Math.max(...group.map(e => (e.column || 0) + 1));

    // Create layout for each event in the group
    for (const eventWithBounds of group) {
      const column = eventWithBounds.column || 0;
      const columnSpan = eventWithBounds.columnSpan || 1;

      // Calculate width and position
      const baseWidth = 100 / totalColumns;
      const widthPercent = baseWidth * columnSpan;
      const leftPercent = baseWidth * column;

      layouts.push({
        event: eventWithBounds.event,
        column,
        columnSpan,
        totalColumns,
        widthPercent: Math.max(widthPercent - 2, 20), // Min 20% width, with 2% gap
        leftPercent: leftPercent + 1, // 1% gap from edge
      });
    }
  }

  return layouts;
}

/**
 * Gets the time slot index for a given time
 * @param {string} time - Time in "HH:MM" format
 * @returns {number} Index of the 30-minute time slot (0-47)
 */
export function getTimeSlotIndex(time: string): number {
  const minutes = timeToMinutes(time);
  return Math.floor(minutes / 30);
}

/**
 * Gets the number of time slots an event spans
 * @param {number} durationMinutes - Duration in minutes
 * @returns {number} Number of 30-minute slots
 */
export function getTimeSlotSpan(durationMinutes: number): number {
  return Math.ceil(durationMinutes / 30);
}
