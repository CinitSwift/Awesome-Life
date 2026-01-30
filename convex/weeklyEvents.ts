import { v } from 'convex/values';
import { mutation, query } from './_generated/server';
import { getAuthUserId } from '@convex-dev/auth/server';

/**
 * Get all active weekly events for the authenticated user's couple
 */
export const getActiveWeeklyEvents = query({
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

    // Query active weekly events
    const weeklyEvents = await ctx.db
      .query('weeklyEvents')
      .withIndex('by_couple_and_status', q =>
        q.eq('coupleId', user.coupleId!).eq('status', 'active')
      )
      .collect();

    return weeklyEvents;
  },
});

/**
 * Get all weekly events (active and paused) for management view
 */
export const getAllWeeklyEvents = query({
  args: {},
  handler: async ctx => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error('Not authenticated');
    }

    const user = await ctx.db.get(userId);
    if (!user?.coupleId) {
      return [];
    }

    const weeklyEvents = await ctx.db
      .query('weeklyEvents')
      .withIndex('by_couple', q => q.eq('coupleId', user.coupleId!))
      .collect();

    return weeklyEvents;
  },
});

/**
 * Create a new weekly event pattern
 */
export const createWeeklyEvent = mutation({
  args: {
    title: v.string(),
    notes: v.optional(v.string()),
    categoryId: v.id('categories'),
    owners: v.union(v.literal('partnerA'), v.literal('partnerB'), v.literal('both')),
    startTime: v.string(), // "14:00" format
    duration: v.number(),
    daysOfWeek: v.array(v.number()), // [1, 5] for Mon, Fri
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error('Not authenticated');
    }

    const user = await ctx.db.get(userId);
    if (!user?.coupleId) {
      throw new Error('User must be part of a couple to create weekly events');
    }

    // Validate startTime format (HH:MM)
    const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
    if (!timeRegex.test(args.startTime)) {
      throw new Error('Invalid time format. Use HH:MM format (e.g., "14:00")');
    }

    // Validate daysOfWeek (1-7, where 1=Monday, 7=Sunday)
    if (args.daysOfWeek.length === 0 || args.daysOfWeek.some(day => day < 1 || day > 7)) {
      throw new Error('Invalid days of week. Must be array of numbers 1-7 (1=Monday, 7=Sunday)');
    }

    // Validate duration
    if (args.duration < 0) {
      throw new Error('Duration must be non-negative');
    }

    const weeklyEventId = await ctx.db.insert('weeklyEvents', {
      coupleId: user.coupleId,
      title: args.title,
      notes: args.notes,
      categoryId: args.categoryId,
      owners: args.owners,
      startTime: args.startTime,
      duration: args.duration,
      daysOfWeek: args.daysOfWeek.sort(), // Sort for consistency
      status: 'active',
      createdAt: Date.now(),
    });

    return weeklyEventId;
  },
});

/**
 * Update an existing weekly event
 */
export const updateWeeklyEvent = mutation({
  args: {
    weeklyEventId: v.id('weeklyEvents'),
    title: v.optional(v.string()),
    notes: v.optional(v.string()),
    categoryId: v.optional(v.id('categories')),
    owners: v.optional(v.union(v.literal('partnerA'), v.literal('partnerB'), v.literal('both'))),
    startTime: v.optional(v.string()),
    duration: v.optional(v.number()),
    daysOfWeek: v.optional(v.array(v.number())),
  },
  handler: async (ctx, { weeklyEventId, ...updates }) => {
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
      throw new Error('Not authorized to update this weekly event');
    }

    // Validate updates if provided
    if (updates.startTime) {
      const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
      if (!timeRegex.test(updates.startTime)) {
        throw new Error('Invalid time format. Use HH:MM format (e.g., "14:00")');
      }
    }

    if (updates.daysOfWeek) {
      if (updates.daysOfWeek.length === 0 || updates.daysOfWeek.some(day => day < 1 || day > 7)) {
        throw new Error('Invalid days of week. Must be array of numbers 1-7 (1=Monday, 7=Sunday)');
      }
      // Sort for consistency
      updates.daysOfWeek = updates.daysOfWeek.sort();
    }

    if (updates.duration !== undefined && updates.duration < 0) {
      throw new Error('Duration must be non-negative');
    }

    await ctx.db.patch(weeklyEventId, updates);
    return weeklyEventId;
  },
});

/**
 * Pause a weekly event (keeps it but stops generating instances)
 */
export const pauseWeeklyEvent = mutation({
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

    const weeklyEvent = await ctx.db.get(weeklyEventId);
    if (!weeklyEvent) {
      throw new Error('Weekly event not found');
    }

    if (weeklyEvent.coupleId !== user.coupleId) {
      throw new Error('Not authorized to modify this weekly event');
    }

    await ctx.db.patch(weeklyEventId, { status: 'paused' });
    return weeklyEventId;
  },
});

/**
 * Resume a paused weekly event
 */
export const resumeWeeklyEvent = mutation({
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

    const weeklyEvent = await ctx.db.get(weeklyEventId);
    if (!weeklyEvent) {
      throw new Error('Weekly event not found');
    }

    if (weeklyEvent.coupleId !== user.coupleId) {
      throw new Error('Not authorized to modify this weekly event');
    }

    await ctx.db.patch(weeklyEventId, { status: 'active' });
    return weeklyEventId;
  },
});

/**
 * Delete a weekly event permanently
 */
export const deleteWeeklyEvent = mutation({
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
      throw new Error('Not authorized to delete this weekly event');
    }

    await ctx.db.delete(weeklyEventId);
    return weeklyEventId;
  },
});
