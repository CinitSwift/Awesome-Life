import { v } from 'convex/values';
import { mutation, query } from './_generated/server';
import { getCurrentUserOrThrow } from './users';

/**
 * Create a new gym entry with automatic PR detection
 * @param {object} args - The gym entry details
 * @param {string} args.exercise - Exercise name
 * @param {number} args.weight - Weight lifted
 * @param {number} args.reps - Number of reps
 * @param {string} [args.notes] - Optional notes
 * @returns {object} Result with entryId, seedsEarned, and isPR flag
 */
export const createGymEntry = mutation({
  args: {
    exercise: v.string(),
    weight: v.number(),
    reps: v.number(),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrow(ctx);
    if (!user.coupleId) throw new Error('No couple found');

    const couple = await ctx.db.get(user.coupleId);
    if (!couple) throw new Error('Couple not found');

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayTime = today.getTime();

    // Check if this is a PR for this exercise
    const previousBest = await ctx.db
      .query('gymEntries')
      .withIndex('by_user_and_exercise', q =>
        q.eq('userId', user._id).eq('exercise', args.exercise)
      )
      .filter(q => q.eq(q.field('isPR'), true))
      .first();

    const isPR = !previousBest || args.weight > previousBest.weight;

    // Count today's gym entries for this user
    const todaysEntries = await ctx.db
      .query('gymEntries')
      .withIndex('by_user_and_date', q => q.eq('userId', user._id).eq('date', todayTime))
      .collect();

    // Count today's PRs
    const todaysPRs = todaysEntries.filter(entry => entry.isPR).length;

    // Calculate seeds earned
    let seedsEarned = 0;
    const maxDailySeeds = 5; // Max 5 seeds from regular gym entries
    const prBonus = 5; // 5 seeds for PR
    const maxDailyPRBonus = 1; // Max 1 PR bonus per day

    // Regular entry seeds (max 5 per day)
    if (todaysEntries.length < maxDailySeeds) {
      seedsEarned += 1;
    }

    // PR bonus (max 1 per day)
    if (isPR && todaysPRs === 0) {
      seedsEarned += prBonus;
    }

    // Create the gym entry
    const entryId = await ctx.db.insert('gymEntries', {
      userId: user._id,
      exercise: args.exercise,
      weight: args.weight,
      reps: args.reps,
      date: todayTime,
      notes: args.notes,
      isPR,
      createdAt: Date.now(),
    });

    // Update couple's seeds
    if (seedsEarned > 0 && 'seeds' in couple) {
      await ctx.db.patch(couple._id, {
        seeds: couple.seeds + seedsEarned,
      });
    }

    return {
      entryId,
      seedsEarned,
      isPR,
    };
  },
});

/**
 * Get gym entries for the current user with filtering options
 * @param {object} args - Filter options
 * @param {number} [args.startDate] - Start date timestamp
 * @param {number} [args.endDate] - End date timestamp
 * @param {string} [args.exercise] - Filter by exercise name
 * @param {number} [args.limit] - Maximum number of entries to return
 * @returns {Array} List of gym entries
 */
export const getGymEntries = query({
  args: {
    startDate: v.optional(v.number()),
    endDate: v.optional(v.number()),
    exercise: v.optional(v.string()),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrow(ctx);

    let query = ctx.db
      .query('gymEntries')
      .withIndex('by_user', q => q.eq('userId', user._id))
      .order('desc');

    // Filter by date range if provided
    if (args.startDate !== undefined || args.endDate !== undefined) {
      query = query.filter(q => {
        let condition = q.eq(q.field('userId'), user._id); // Always true, just to start the condition
        if (args.startDate !== undefined) {
          condition = q.and(condition, q.gte(q.field('date'), args.startDate));
        }
        if (args.endDate !== undefined) {
          condition = q.and(condition, q.lte(q.field('date'), args.endDate));
        }
        return condition;
      });
    }

    // Filter by exercise if provided
    if (args.exercise) {
      query = query.filter(q => q.eq(q.field('exercise'), args.exercise));
    }

    // Apply limit if provided
    const entries = args.limit ? await query.take(args.limit) : await query.collect();

    return entries;
  },
});

/**
 * Get personal records for each exercise
 * @returns {Array} List of PRs grouped by exercise
 */
export const getPersonalRecords = query({
  args: {},
  handler: async ctx => {
    const user = await getCurrentUserOrThrow(ctx);

    // Get all PR entries
    const prEntries = await ctx.db
      .query('gymEntries')
      .withIndex('by_user', q => q.eq('userId', user._id))
      .filter(q => q.eq(q.field('isPR'), true))
      .collect();

    // Group by exercise and get the latest PR for each
    const prsByExercise = new Map<string, (typeof prEntries)[0]>();

    for (const entry of prEntries) {
      const existing = prsByExercise.get(entry.exercise);
      if (
        !existing ||
        entry.weight > existing.weight ||
        (entry.weight === existing.weight && entry.createdAt > existing.createdAt)
      ) {
        prsByExercise.set(entry.exercise, entry);
      }
    }

    // Convert to array and sort by most recent
    return Array.from(prsByExercise.values()).sort((a, b) => b.createdAt - a.createdAt);
  },
});

/**
 * Get recent distinct exercises for autocomplete
 * @param {object} args - Query options
 * @param {number} [args.limit] - Maximum number of exercises to return
 * @returns {Array<string>} List of exercise names
 */
export const getRecentExercises = query({
  args: {
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrow(ctx);
    const limit = args.limit || 20;

    // Get recent entries
    const recentEntries = await ctx.db
      .query('gymEntries')
      .withIndex('by_user', q => q.eq('userId', user._id))
      .order('desc')
      .take(100); // Get last 100 entries to find distinct exercises

    // Extract unique exercises
    const exercises = new Set<string>();
    for (const entry of recentEntries) {
      exercises.add(entry.exercise);
      if (exercises.size >= limit) break;
    }

    return Array.from(exercises);
  },
});

/**
 * Update an existing gym entry
 * @param {object} args - Update details
 * @param {Id<'gymEntries'>} args.entryId - Entry ID to update
 * @param {string} [args.exercise] - New exercise name
 * @param {number} [args.weight] - New weight
 * @param {number} [args.reps] - New reps
 * @param {string} [args.notes] - New notes
 * @returns {object} Update result with potential PR status change
 */
export const updateGymEntry = mutation({
  args: {
    entryId: v.id('gymEntries'),
    exercise: v.optional(v.string()),
    weight: v.optional(v.number()),
    reps: v.optional(v.number()),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrow(ctx);

    const entry = await ctx.db.get(args.entryId);
    if (!entry) throw new Error('Entry not found');
    if (entry.userId !== user._id) throw new Error('Unauthorized');

    const updates: any = {};
    if (args.exercise !== undefined) updates.exercise = args.exercise;
    if (args.weight !== undefined) updates.weight = args.weight;
    if (args.reps !== undefined) updates.reps = args.reps;
    if (args.notes !== undefined) updates.notes = args.notes;

    // Check if this update creates a new PR
    if (args.weight !== undefined || args.exercise !== undefined) {
      const exercise = args.exercise || entry.exercise;
      const weight = args.weight || entry.weight;

      const currentBest = await ctx.db
        .query('gymEntries')
        .withIndex('by_user_and_exercise', q => q.eq('userId', user._id).eq('exercise', exercise))
        .filter(q => q.and(q.eq(q.field('isPR'), true), q.neq(q.field('_id'), args.entryId)))
        .first();

      updates.isPR = !currentBest || weight > currentBest.weight;
    }

    await ctx.db.patch(args.entryId, updates);

    return {
      success: true,
      isPR: updates.isPR,
    };
  },
});

/**
 * Delete a gym entry
 * @param {object} args - Delete details
 * @param {Id<'gymEntries'>} args.entryId - Entry ID to delete
 * @returns {object} Deletion result
 */
export const deleteGymEntry = mutation({
  args: {
    entryId: v.id('gymEntries'),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUserOrThrow(ctx);

    const entry = await ctx.db.get(args.entryId);
    if (!entry) throw new Error('Entry not found');
    if (entry.userId !== user._id) throw new Error('Unauthorized');

    await ctx.db.delete(args.entryId);

    return { success: true };
  },
});
