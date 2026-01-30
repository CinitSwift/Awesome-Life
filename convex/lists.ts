// convex/lists.ts
import { getAuthUserId } from '@convex-dev/auth/server';
import { v } from 'convex/values';
import { mutation, query } from './_generated/server';

/**
 * Get all list items for the current user's couple
 */
export const getListItems = query({
  args: {
    type: v.optional(v.union(v.literal('movie'), v.literal('restaurant'))),
    status: v.optional(v.union(v.literal('active'), v.literal('completed'))),
  },
  returns: v.array(
    v.object({
      _id: v.id('listItems'),
      _creationTime: v.number(),
      coupleId: v.id('couples'),
      type: v.union(v.literal('movie'), v.literal('restaurant')),
      title: v.string(),
      notes: v.optional(v.string()),
      status: v.union(v.literal('active'), v.literal('completed')),
      rating: v.optional(v.number()),
      completedAt: v.optional(v.number()),
      createdAt: v.number(),
    })
  ),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return [];
    }

    const user = await ctx.db.get(userId);
    if (!user || !user.coupleId) {
      return [];
    }

    // Use the full composite index for better performance when both type and status are provided
    let query;
    if (args.type && args.status) {
      query = ctx.db
        .query('listItems')
        .withIndex('by_couple_type_status', q =>
          q.eq('coupleId', user.coupleId!).eq('type', args.type!).eq('status', args.status!)
        );
    } else if (args.type) {
      query = ctx.db
        .query('listItems')
        .withIndex('by_couple_and_type', q =>
          q.eq('coupleId', user.coupleId!).eq('type', args.type!)
        );
      if (args.status) {
        query = query.filter(q => q.eq(q.field('status'), args.status));
      }
    } else {
      query = ctx.db
        .query('listItems')
        .withIndex('by_couple_and_type', q => q.eq('coupleId', user.coupleId!));
      if (args.status) {
        query = query.filter(q => q.eq(q.field('status'), args.status));
      }
    }

    const items = await query.collect();
    return items.sort((a, b) => b.createdAt - a.createdAt);
  },
});

/**
 * Create a new list item
 */
export const createListItem = mutation({
  args: {
    type: v.union(v.literal('movie'), v.literal('restaurant')),
    title: v.string(),
    notes: v.optional(v.string()),
  },
  returns: v.id('listItems'),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error('Not authenticated');
    }

    const user = await ctx.db.get(userId);
    if (!user || !user.coupleId) {
      throw new Error('User does not have a couple account');
    }

    const itemId = await ctx.db.insert('listItems', {
      coupleId: user.coupleId,
      type: args.type,
      title: args.title.trim(),
      notes: args.notes?.trim(),
      status: 'active',
      createdAt: Date.now(),
    });

    return itemId;
  },
});

/**
 * Update an existing list item
 */
export const updateListItem = mutation({
  args: {
    itemId: v.id('listItems'),
    title: v.optional(v.string()),
    notes: v.optional(v.string()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error('Not authenticated');
    }

    const user = await ctx.db.get(userId);
    if (!user || !user.coupleId) {
      throw new Error('User does not have a couple account');
    }

    const item = await ctx.db.get(args.itemId);
    if (!item || item.coupleId !== user.coupleId) {
      throw new Error('List item not found or access denied');
    }

    const updates: {
      title?: string;
      notes?: string;
    } = {};
    if (args.title !== undefined) {
      updates.title = args.title.trim();
    }
    if (args.notes !== undefined) {
      updates.notes = args.notes?.trim();
    }

    await ctx.db.patch(args.itemId, updates);
  },
});

/**
 * Complete a list item with optional rating
 */
export const completeListItem = mutation({
  args: {
    itemId: v.id('listItems'),
    rating: v.optional(v.number()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error('Not authenticated');
    }

    const user = await ctx.db.get(userId);
    if (!user || !user.coupleId) {
      throw new Error('User does not have a couple account');
    }

    const item = await ctx.db.get(args.itemId);
    if (!item || item.coupleId !== user.coupleId) {
      throw new Error('List item not found or access denied');
    }

    if (args.rating && (args.rating < 1 || args.rating > 5)) {
      throw new Error('Rating must be between 1 and 5');
    }

    await ctx.db.patch(args.itemId, {
      status: 'completed',
      rating: args.rating,
      completedAt: Date.now(),
    });
  },
});

/**
 * Reactivate a completed list item
 */
export const reactivateListItem = mutation({
  args: {
    itemId: v.id('listItems'),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error('Not authenticated');
    }

    const user = await ctx.db.get(userId);
    if (!user || !user.coupleId) {
      throw new Error('User does not have a couple account');
    }

    const item = await ctx.db.get(args.itemId);
    if (!item || item.coupleId !== user.coupleId) {
      throw new Error('List item not found or access denied');
    }

    await ctx.db.patch(args.itemId, {
      status: 'active',
      rating: undefined,
      completedAt: undefined,
    });
  },
});

/**
 * Delete a list item
 */
export const deleteListItem = mutation({
  args: {
    itemId: v.id('listItems'),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error('Not authenticated');
    }

    const user = await ctx.db.get(userId);
    if (!user || !user.coupleId) {
      throw new Error('User does not have a couple account');
    }

    const item = await ctx.db.get(args.itemId);
    if (!item || item.coupleId !== user.coupleId) {
      throw new Error('List item not found or access denied');
    }

    await ctx.db.delete(args.itemId);
  },
});
