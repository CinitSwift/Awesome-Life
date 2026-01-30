import { v } from 'convex/values';
import { mutation, query } from './_generated/server';
import { getAuthUserId } from '@convex-dev/auth/server';

/**
 * Helper function to check and enforce daily cap for task completion rewards
 * Returns the number of seeds that can be awarded (0 if cap reached)
 */
async function checkDailyCap(
  ctx: any,
  coupleId: string,
  requestedSeeds: number = 1
): Promise<number> {
  const today = new Date().toISOString().split('T')[0];

  // Count today's event completions
  const todaysEventCompletions = await ctx.db
    .query('eventCompletions')
    .withIndex('by_couple_and_date', (q: any) =>
      q.eq('coupleId', coupleId).eq('completedDate', today)
    )
    .collect();

  // Count today's one-off event completions
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date();
  endOfDay.setHours(23, 59, 59, 999);

  const todaysOneOffCompletions = await ctx.db
    .query('events')
    .withIndex('by_couple_and_date', (q: any) =>
      q
        .eq('coupleId', coupleId)
        .gte('startDateTime', startOfDay.getTime())
        .lte('startDateTime', endOfDay.getTime())
    )
    .filter((q: any) => q.eq(q.field('status'), 'completed'))
    .filter((q: any) => {
      // Only count completions from today
      const completedAt = q.field('completedAt');
      return q.and(
        q.neq(completedAt, undefined),
        q.gte(completedAt, startOfDay.getTime()),
        q.lte(completedAt, endOfDay.getTime())
      );
    })
    .collect();

  // TODO: Also count goal and list item completions from today

  const totalCompletionsToday = todaysEventCompletions.length + todaysOneOffCompletions.length;
  const DAILY_CAP = 25;

  if (totalCompletionsToday >= DAILY_CAP) {
    return 0; // Cap reached
  }

  // Return the lesser of requested seeds or remaining capacity
  return Math.min(requestedSeeds, DAILY_CAP - totalCompletionsToday);
}

/**
 * Get today's complete agenda (merged weekly patterns + one-off events)
 * Always loads all events - filtering should be done client-side
 */
export const getTodaysAgenda = query({
  args: {},
  handler: async ctx => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error('Not authenticated');
    }

    // Get user's couple
    const user = await ctx.db.get(userId);
    if (!user?.coupleId) {
      return [];
    }

    // Determine which partner this user is
    const couple = await ctx.db.get(user.coupleId);
    if (!couple) {
      return [];
    }
    const userRole = couple.partnerAId === userId ? 'partnerA' : 'partnerB';

    // Get today's date info
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const endOfDay = startOfDay + 24 * 60 * 60 * 1000 - 1;
    const dayOfWeek = now.getDay() === 0 ? 7 : now.getDay(); // Convert Sunday from 0 to 7
    const todayString = now.toISOString().split('T')[0];

    // Get all one-off events for today
    const oneOffEvents = await ctx.db
      .query('events')
      .withIndex('by_couple_and_date', q =>
        q
          .eq('coupleId', user.coupleId!)
          .gte('startDateTime', startOfDay)
          .lte('startDateTime', endOfDay)
      )
      .collect();

    // Get all active weekly events that occur today
    const weeklyEvents = await ctx.db
      .query('weeklyEvents')
      .withIndex('by_couple_and_status', q =>
        q.eq('coupleId', user.coupleId!).eq('status', 'active')
      )
      .collect();

    // Get today's completion records for weekly events
    const todaysCompletions = await ctx.db
      .query('eventCompletions')
      .withIndex('by_couple_and_date', q =>
        q.eq('coupleId', user.coupleId!).eq('completedDate', todayString)
      )
      .collect();

    const completedWeeklyEventIds = new Set(todaysCompletions.map(c => c.weeklyEventId));

    // Filter weekly events for today and convert to agenda items
    const todaysWeeklyEvents = weeklyEvents
      .filter(weeklyEvent => weeklyEvent.daysOfWeek.includes(dayOfWeek))
      .map(weeklyEvent => {
        // Parse time and create timestamp for today
        const [hours, minutes] = weeklyEvent.startTime.split(':').map(Number);
        const eventDate = new Date(
          now.getFullYear(),
          now.getMonth(),
          now.getDate(),
          hours,
          minutes
        );

        // Check if this weekly event was completed today
        const isCompleted = completedWeeklyEventIds.has(weeklyEvent._id);
        const completion = todaysCompletions.find(c => c.weeklyEventId === weeklyEvent._id);

        return {
          _id: `weekly_${weeklyEvent._id}` as any, // Temporary ID for UI
          _creationTime: weeklyEvent._creationTime,
          coupleId: weeklyEvent.coupleId,
          title: weeklyEvent.title,
          notes: weeklyEvent.notes,
          categoryId: weeklyEvent.categoryId,
          owners: weeklyEvent.owners,
          startDateTime: eventDate.getTime(),
          duration: weeklyEvent.duration,
          weeklyEventId: weeklyEvent._id,
          status: isCompleted ? ('completed' as const) : ('pending' as const),
          completedAt: completion?.completedAt,
          createdAt: weeklyEvent.createdAt,
          isFromWeeklyPattern: true, // Flag to distinguish in UI
        };
      });

    // Check for one-off events that override weekly patterns
    const overriddenWeeklyEventIds = new Set(
      oneOffEvents.filter(event => event.weeklyEventId).map(event => event.weeklyEventId!)
    );

    // Filter out overridden weekly events
    const finalWeeklyEvents = todaysWeeklyEvents.filter(
      weeklyEvent => !overriddenWeeklyEventIds.has(weeklyEvent.weeklyEventId!)
    );

    // Add flag to one-off events
    const flaggedOneOffEvents = oneOffEvents.map(event => ({
      ...event,
      isFromWeeklyPattern: false,
    }));

    // Combine and sort by time
    const allEvents = [...finalWeeklyEvents, ...flaggedOneOffEvents].sort(
      (a, b) => a.startDateTime - b.startDateTime
    );

    return allEvents;
  },
});

/**
 * Get today's one-off events only (for backward compatibility)
 */
export const getTodaysEvents = query({
  args: {},
  handler: async ctx => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error('Not authenticated');
    }

    // Get user's couple
    const user = await ctx.db.get(userId);
    if (!user?.coupleId) {
      return [];
    }

    // Get today's date range (start and end of day in milliseconds)
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const endOfDay = startOfDay + 24 * 60 * 60 * 1000 - 1;

    // Query events for today
    const events = await ctx.db
      .query('events')
      .withIndex('by_couple_and_date', q =>
        q
          .eq('coupleId', user.coupleId!)
          .gte('startDateTime', startOfDay)
          .lte('startDateTime', endOfDay)
      )
      .order('asc')
      .collect();

    return events;
  },
});

/**
 * Get events for a specific date range
 */
export const getEventsByDateRange = query({
  args: {
    startDate: v.number(),
    endDate: v.number(),
  },
  handler: async (ctx, { startDate, endDate }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error('Not authenticated');
    }

    const user = await ctx.db.get(userId);
    if (!user?.coupleId) {
      return [];
    }

    const events = await ctx.db
      .query('events')
      .withIndex('by_couple_and_date', q =>
        q
          .eq('coupleId', user.coupleId!)
          .gte('startDateTime', startDate)
          .lte('startDateTime', endDate)
      )
      .order('asc')
      .collect();

    return events;
  },
});

/**
 * Get a single event by ID
 */
export const getEventById = query({
  args: {
    eventId: v.id('events'),
  },
  handler: async (ctx, { eventId }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error('Not authenticated');
    }

    const event = await ctx.db.get(eventId);
    if (!event) {
      return null;
    }

    // Check if user has access to this event
    const user = await ctx.db.get(userId);
    if (!user?.coupleId || event.coupleId !== user.coupleId) {
      throw new Error('Not authorized to view this event');
    }

    return event;
  },
});

/**
 * Get upcoming one-off events for list view
 */
export const getUpcomingOneOffEvents = query({
  args: {
    limit: v.optional(v.number()),
  },
  handler: async (ctx, { limit = 50 }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error('Not authenticated');
    }

    const user = await ctx.db.get(userId);
    if (!user?.coupleId) {
      return [];
    }

    // Get events from now to 30 days in the future
    const now = Date.now();
    const futureDate = now + 30 * 24 * 60 * 60 * 1000;

    const events = await ctx.db
      .query('events')
      .withIndex('by_couple_and_date', q =>
        q.eq('coupleId', user.coupleId!).gte('startDateTime', now).lte('startDateTime', futureDate)
      )
      .order('asc')
      .take(limit);

    return events;
  },
});

/**
 * Get all events for the week (for weekly timetable view)
 */
export const getWeeklyEvents = query({
  args: {
    weekStartDate: v.number(), // Start of week in milliseconds
  },
  handler: async (ctx, { weekStartDate }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error('Not authenticated');
    }

    const user = await ctx.db.get(userId);
    if (!user?.coupleId) {
      return [];
    }

    // Calculate end of week (7 days later)
    const weekEndDate = weekStartDate + 7 * 24 * 60 * 60 * 1000 - 1;

    const events = await ctx.db
      .query('events')
      .withIndex('by_couple_and_date', q =>
        q
          .eq('coupleId', user.coupleId!)
          .gte('startDateTime', weekStartDate)
          .lte('startDateTime', weekEndDate)
      )
      .order('asc')
      .collect();

    return events;
  },
});

/**
 * Get merged agenda for an entire week (weekly patterns + one-off events)
 * Similar to getTodaysAgenda but for a full week view
 */
export const getWeekAgenda = query({
  args: {
    weekStartDate: v.number(), // Start of week in milliseconds
  },
  handler: async (ctx, { weekStartDate }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error('Not authenticated');
    }

    const user = await ctx.db.get(userId);
    if (!user?.coupleId) {
      return [];
    }

    // Get week date range
    const weekEndDate = weekStartDate + 7 * 24 * 60 * 60 * 1000;

    // 1. Fetch all one-off events for the week
    const oneOffEvents = await ctx.db
      .query('events')
      .withIndex('by_couple_and_date', q =>
        q
          .eq('coupleId', user.coupleId!)
          .gte('startDateTime', weekStartDate)
          .lt('startDateTime', weekEndDate)
      )
      .collect();

    // 2. Fetch all active weekly event patterns for this couple
    const weeklyPatterns = await ctx.db
      .query('weeklyEvents')
      .withIndex('by_couple', q => q.eq('coupleId', user.coupleId!))
      .filter(q => q.eq(q.field('status'), 'active'))
      .collect();

    // 3. Generate event instances from weekly patterns for each day of the week
    const weeklyEventInstances = [];

    for (let dayOffset = 0; dayOffset < 7; dayOffset++) {
      const currentDate = new Date(weekStartDate + dayOffset * 24 * 60 * 60 * 1000);
      const dayOfWeek = currentDate.getDay() === 0 ? 7 : currentDate.getDay(); // Convert Sunday (0) to 7
      const dateString = currentDate.toISOString().split('T')[0];

      // Find weekly patterns that occur on this day
      const patternsForDay = weeklyPatterns.filter(pattern =>
        pattern.daysOfWeek.includes(dayOfWeek)
      );

      for (const pattern of patternsForDay) {
        // Parse time and create event instance
        const [hours, minutes] = pattern.startTime.split(':').map(Number);
        const eventDateTime = new Date(currentDate);
        eventDateTime.setHours(hours, minutes, 0, 0);

        // Check if this pattern was already completed on this day
        const completion = await ctx.db
          .query('eventCompletions')
          .withIndex('by_couple_weekly_date', q =>
            q
              .eq('coupleId', user.coupleId!)
              .eq('weeklyEventId', pattern._id)
              .eq('completedDate', dateString)
          )
          .first();

        weeklyEventInstances.push({
          _id: `${pattern._id}_${dateString}`, // Virtual ID for UI
          _creationTime: pattern._creationTime,
          coupleId: pattern.coupleId,
          title: pattern.title,
          notes: pattern.notes,
          categoryId: pattern.categoryId,
          owners: pattern.owners,
          startDateTime: eventDateTime.getTime(),
          duration: pattern.duration,
          weeklyEventId: pattern._id,
          status: completion ? ('completed' as const) : ('pending' as const),
          completedAt: completion?.completedAt,
          createdAt: pattern.createdAt,
          isFromWeeklyPattern: true, // Flag to distinguish in UI
        });
      }
    }

    // 4. Filter out weekly events that are overridden by one-off events
    const overriddenWeeklyEventIds = new Set(
      oneOffEvents.filter(event => event.weeklyEventId).map(event => event.weeklyEventId!)
    );

    const finalWeeklyEvents = weeklyEventInstances.filter(instance => {
      // Check if this specific instance is overridden
      const instanceDate = new Date(instance.startDateTime).toISOString().split('T')[0];
      const isOverridden = oneOffEvents.some(
        oneOff =>
          oneOff.weeklyEventId === instance.weeklyEventId &&
          new Date(oneOff.startDateTime).toISOString().split('T')[0] === instanceDate
      );
      return !isOverridden;
    });

    // 5. Add flag to one-off events
    const flaggedOneOffEvents = oneOffEvents.map(event => ({
      ...event,
      isFromWeeklyPattern: false,
    }));

    // 6. Combine and sort by date/time
    const allEvents = [...finalWeeklyEvents, ...flaggedOneOffEvents].sort(
      (a, b) => a.startDateTime - b.startDateTime
    );

    return allEvents;
  },
});

/**
 * Create a new one-off event
 */
export const createEvent = mutation({
  args: {
    title: v.string(),
    notes: v.optional(v.string()),
    categoryId: v.id('categories'),
    owners: v.union(v.literal('partnerA'), v.literal('partnerB'), v.literal('both')),
    startDateTime: v.number(),
    duration: v.number(),
    weeklyEventId: v.optional(v.id('weeklyEvents')), // For linking to weekly pattern
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error('Not authenticated');
    }

    const user = await ctx.db.get(userId);
    if (!user?.coupleId) {
      throw new Error('User must be part of a couple to create events');
    }

    const eventId = await ctx.db.insert('events', {
      coupleId: user.coupleId,
      title: args.title,
      notes: args.notes,
      categoryId: args.categoryId,
      owners: args.owners,
      startDateTime: args.startDateTime,
      duration: args.duration,
      weeklyEventId: args.weeklyEventId,
      status: 'pending',
      createdAt: Date.now(),
    });

    return eventId;
  },
});

/**
 * Update an existing one-off event
 */
export const updateEvent = mutation({
  args: {
    eventId: v.id('events'),
    title: v.optional(v.string()),
    notes: v.optional(v.string()),
    categoryId: v.optional(v.id('categories')),
    owners: v.optional(v.union(v.literal('partnerA'), v.literal('partnerB'), v.literal('both'))),
    startDateTime: v.optional(v.number()),
    duration: v.optional(v.number()),
    weeklyEventId: v.optional(v.id('weeklyEvents')),
  },
  handler: async (ctx, { eventId, ...updates }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error('Not authenticated');
    }

    const user = await ctx.db.get(userId);
    if (!user?.coupleId) {
      throw new Error('User must be part of a couple');
    }

    // Verify the event belongs to the user's couple
    const event = await ctx.db.get(eventId);
    if (!event) {
      throw new Error('Event not found');
    }

    if (event.coupleId !== user.coupleId) {
      throw new Error('Not authorized to update this event');
    }

    await ctx.db.patch(eventId, updates);
    return eventId;
  },
});

/**
 * Delete an event
 */
export const deleteEvent = mutation({
  args: {
    eventId: v.id('events'),
  },
  handler: async (ctx, { eventId }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error('Not authenticated');
    }

    const user = await ctx.db.get(userId);
    if (!user?.coupleId) {
      throw new Error('User must be part of a couple');
    }

    // Verify the event belongs to the user's couple
    const event = await ctx.db.get(eventId);
    if (!event) {
      throw new Error('Event not found');
    }

    if (event.coupleId !== user.coupleId) {
      throw new Error('Not authorized to delete this event');
    }

    await ctx.db.delete(eventId);
    return eventId;
  },
});

/**
 * Mark an event as completed
 */
export const markEventCompleted = mutation({
  args: {
    eventId: v.id('events'),
  },
  handler: async (ctx, { eventId }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error('Not authenticated');
    }

    const user = await ctx.db.get(userId);
    if (!user?.coupleId) {
      throw new Error('User must be part of a couple');
    }

    // Verify the event belongs to the user's couple
    const event = await ctx.db.get(eventId);
    if (!event) {
      throw new Error('Event not found');
    }

    if (event.coupleId !== user.coupleId) {
      throw new Error('Not authorized to update this event');
    }

    if (event.status === 'completed') {
      throw new Error('Event is already completed');
    }

    // Check ownership - only allow completion of own events or shared events
    const couple = await ctx.db.get(user.coupleId);
    if (!couple) {
      throw new Error('Couple not found');
    }

    // Determine which partner this user is
    const userRole = couple.partnerAId === userId ? 'partnerA' : 'partnerB';

    // Check if user can complete this event (must be owner or shared)
    if (event.owners !== userRole && event.owners !== 'both') {
      throw new Error('You can only complete your own events or shared events');
    }

    // Update event status and completion time
    await ctx.db.patch(eventId, {
      status: 'completed',
      completedAt: Date.now(),
    });

    // Award seeds to the couple (1 seed per completed event)
    const seedsToAward = await checkDailyCap(ctx, event.coupleId, 1);
    await ctx.db.patch(event.coupleId, {
      seeds: couple.seeds + seedsToAward,
    });

    return eventId;
  },
});

/**
 * Cancel an event
 */
export const cancelEvent = mutation({
  args: {
    eventId: v.id('events'),
  },
  handler: async (ctx, { eventId }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error('Not authenticated');
    }

    const user = await ctx.db.get(userId);
    if (!user?.coupleId) {
      throw new Error('User must be part of a couple');
    }

    // Verify the event belongs to the user's couple
    const event = await ctx.db.get(eventId);
    if (!event) {
      throw new Error('Event not found');
    }

    if (event.coupleId !== user.coupleId) {
      throw new Error('Not authorized to update this event');
    }

    await ctx.db.patch(eventId, {
      status: 'cancelled',
    });

    return eventId;
  },
});

/**
 * Mark a weekly event pattern as completed for today
 */
export const markWeeklyEventCompleted = mutation({
  args: {
    weeklyEventId: v.id('weeklyEvents'),
  },
  handler: async (ctx, { weeklyEventId }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error('Not authenticated');
    }

    const user = await ctx.db.get(userId);
    if (!user?.coupleId) {
      throw new Error('User must be part of a couple');
    }

    // Verify the weekly event belongs to the user's couple
    const weeklyEvent = await ctx.db.get(weeklyEventId);
    if (!weeklyEvent) {
      throw new Error('Weekly event not found');
    }

    if (weeklyEvent.coupleId !== user.coupleId) {
      throw new Error('Not authorized to complete this event');
    }

    // Check ownership - only allow completion of own events or shared events
    const couple = await ctx.db.get(user.coupleId);
    if (!couple) {
      throw new Error('Couple not found');
    }

    // Determine which partner this user is
    const userRole = couple.partnerAId === userId ? 'partnerA' : 'partnerB';

    // Check if user can complete this event (must be owner or shared)
    if (weeklyEvent.owners !== userRole && weeklyEvent.owners !== 'both') {
      throw new Error('You can only complete your own events or shared events');
    }

    // Get today's date in YYYY-MM-DD format
    const today = new Date();
    const todayString = today.toISOString().split('T')[0];

    // Check if already completed today
    const existingCompletion = await ctx.db
      .query('eventCompletions')
      .withIndex('by_couple_weekly_date', q =>
        q
          .eq('coupleId', user.coupleId!)
          .eq('weeklyEventId', weeklyEventId)
          .eq('completedDate', todayString)
      )
      .first();

    if (existingCompletion) {
      throw new Error('This event has already been completed today');
    }

    // Create completion record
    await ctx.db.insert('eventCompletions', {
      coupleId: user.coupleId,
      weeklyEventId,
      completedDate: todayString,
      completedBy: userRole,
      completedAt: Date.now(),
    });

    // Award seeds to the couple (1 seed per completed event)
    const seedsToAward = await checkDailyCap(ctx, user.coupleId, 1);
    await ctx.db.patch(user.coupleId, {
      seeds: couple.seeds + seedsToAward,
    });

    return weeklyEventId;
  },
});
