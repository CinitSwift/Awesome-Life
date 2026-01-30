import { v } from 'convex/values';
import { mutation, query } from './_generated/server';
import { getAuthUserId } from '@convex-dev/auth/server';

/**
 * Get all categories for the authenticated couple
 * @returns Array of categories for the couple
 */
export const getCategories = query({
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

    const categories = await ctx.db
      .query('categories')
      .withIndex('by_couple', q => q.eq('coupleId', user.coupleId!))
      .collect();

    return categories;
  },
});

/**
 * Get a specific category by ID
 * @param categoryId - The ID of the category to retrieve
 * @returns The category object or null if not found
 */
export const getCategoryById = query({
  args: { categoryId: v.id('categories') },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error('Not authenticated');
    }

    const user = await ctx.db.get(userId);
    if (!user?.coupleId) {
      throw new Error('User not in a couple');
    }

    const category = await ctx.db.get(args.categoryId);

    // Verify the category belongs to the couple
    if (category && category.coupleId !== user.coupleId) {
      throw new Error('Category not found');
    }

    return category;
  },
});

/**
 * Create a new category for the couple
 * @param name - The name of the category
 * @param color - The hex color code
 * @returns The newly created category
 */
export const createCategory = mutation({
  args: {
    name: v.string(),
    color: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error('Not authenticated');
    }

    const user = await ctx.db.get(userId);
    if (!user?.coupleId) {
      throw new Error('User not in a couple');
    }

    // Validate inputs
    if (args.name.trim().length === 0) {
      throw new Error('Category name cannot be empty');
    }

    if (args.name.length > 50) {
      throw new Error('Category name must be 50 characters or less');
    }

    // Validate hex color format
    const hexColorRegex = /^#[0-9A-Fa-f]{6}$/;
    if (!hexColorRegex.test(args.color)) {
      throw new Error('Invalid color format. Use hex color code (e.g., #FF6B6B)');
    }

    // Check for duplicate category names
    const existingCategory = await ctx.db
      .query('categories')
      .withIndex('by_couple_and_name', q =>
        q.eq('coupleId', user.coupleId!).eq('name', args.name!.trim())
      )
      .first();

    if (existingCategory) {
      throw new Error('A category with this name already exists');
    }

    // Create the category
    const categoryId = await ctx.db.insert('categories', {
      coupleId: user.coupleId!,
      name: args.name.trim(),
      color: args.color.toUpperCase(),
      isDefault: false,
      createdAt: Date.now(),
    });

    return await ctx.db.get(categoryId);
  },
});

/**
 * Update an existing category
 * @param categoryId - The ID of the category to update
 * @param name - The new name (optional)
 * @param color - The new color (optional)
 * @returns The updated category
 */
export const updateCategory = mutation({
  args: {
    categoryId: v.id('categories'),
    name: v.optional(v.string()),
    color: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error('Not authenticated');
    }

    const user = await ctx.db.get(userId);
    if (!user?.coupleId) {
      throw new Error('User not in a couple');
    }

    const category = await ctx.db.get(args.categoryId);

    if (!category || category.coupleId !== user.coupleId) {
      throw new Error('Category not found');
    }

    const updates: any = {};

    // Validate and apply name update
    if (args.name !== undefined) {
      if (args.name.trim().length === 0) {
        throw new Error('Category name cannot be empty');
      }

      if (args.name.length > 50) {
        throw new Error('Category name must be 50 characters or less');
      }

      // Check for duplicate names (excluding current category)
      const existingCategory = await ctx.db
        .query('categories')
        .withIndex('by_couple_and_name', q =>
          q.eq('coupleId', user.coupleId!).eq('name', args.name!.trim())
        )
        .first();

      if (existingCategory && existingCategory._id !== args.categoryId) {
        throw new Error('A category with this name already exists');
      }

      updates.name = args.name.trim();
    }

    // Validate and apply color update
    if (args.color !== undefined) {
      const hexColorRegex = /^#[0-9A-Fa-f]{6}$/;
      if (!hexColorRegex.test(args.color)) {
        throw new Error('Invalid color format. Use hex color code (e.g., #FF6B6B)');
      }
      updates.color = args.color.toUpperCase();
    }

    // Update the category
    await ctx.db.patch(args.categoryId, updates);

    return await ctx.db.get(args.categoryId);
  },
});

/**
 * Delete a category
 * @param categoryId - The ID of the category to delete
 * @returns Success boolean
 */
export const deleteCategory = mutation({
  args: { categoryId: v.id('categories') },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error('Not authenticated');
    }

    const user = await ctx.db.get(userId);
    if (!user?.coupleId) {
      throw new Error('User not in a couple');
    }

    const category = await ctx.db.get(args.categoryId);

    if (!category || category.coupleId !== user.coupleId) {
      throw new Error('Category not found');
    }

    // Don't allow deletion of default categories
    if (category.isDefault) {
      throw new Error('Cannot delete default categories');
    }

    // Check if the category is in use by any events
    const eventsUsingCategory = await ctx.db
      .query('events')
      .filter(q => q.eq(q.field('categoryId'), args.categoryId))
      .first();

    if (eventsUsingCategory) {
      throw new Error('Cannot delete category that is being used by events');
    }

    // Check if the category is in use by any weekly events
    const weeklyEventsUsingCategory = await ctx.db
      .query('weeklyEvents')
      .filter(q => q.eq(q.field('categoryId'), args.categoryId))
      .first();

    if (weeklyEventsUsingCategory) {
      throw new Error('Cannot delete category that is being used by weekly events');
    }

    // Delete the category
    await ctx.db.delete(args.categoryId);

    return true;
  },
});

/**
 * Initialize default categories for a new couple
 * This is an internal function to be called from other mutations
 * @param ctx - The Convex context
 * @param args - Contains the coupleId
 * @returns Array of created category IDs
 */
export async function initializeDefaultCategories(
  ctx: any,
  args: { coupleId: string }
): Promise<string[]> {
  // Define default categories
  const defaultCategories = [
    { name: 'Gym', color: '#FF6B6B' },
    { name: 'Work', color: '#4ECDC4' },
    { name: 'Personal', color: '#45B7D1' },
    { name: 'Shared', color: '#96CEB4' },
  ];

  const categoryIds = [];

  for (const cat of defaultCategories) {
    const categoryId = await ctx.db.insert('categories', {
      coupleId: args.coupleId,
      name: cat.name,
      color: cat.color,
      isDefault: true,
      createdAt: Date.now(),
    });
    categoryIds.push(categoryId);
  }

  return categoryIds;
}
