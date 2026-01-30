import { mutation } from '../_generated/server';
import { v } from 'convex/values';

/**
 * Migration to convert hardcoded category strings to category IDs
 * This should be run once after deploying the new category system
 */
export const migrateToCategories = mutation({
  args: {},
  handler: async ctx => {
    // Get all couples
    const couples = await ctx.db.query('couples').collect();

    // Category mapping for migration
    const categoryMapping: Record<string, { name: string; color: string }> = {
      gym: { name: 'Gym', color: '#FF6B6B' },
      work: { name: 'Work', color: '#4ECDC4' },
      personal: { name: 'Personal', color: '#45B7D1' },
      shared: { name: 'Shared', color: '#96CEB4' },
    };

    let migratedEvents = 0;
    let migratedWeeklyEvents = 0;
    let createdCategories = 0;

    for (const couple of couples) {
      // Check if couple already has categories
      const existingCategories = await ctx.db
        .query('categories')
        .withIndex('by_couple', q => q.eq('coupleId', couple._id))
        .collect();

      // Create category map for this couple
      const categoryIdMap: Record<string, string> = {};

      if (existingCategories.length === 0) {
        // Create default categories for this couple
        for (const [oldKey, catData] of Object.entries(categoryMapping)) {
          const categoryId = await ctx.db.insert('categories', {
            coupleId: couple._id,
            name: catData.name,
            color: catData.color,
            isDefault: true,
            createdAt: Date.now(),
          });
          categoryIdMap[oldKey] = categoryId;
          createdCategories++;
        }
      } else {
        // Map existing categories by name
        for (const cat of existingCategories) {
          const oldKey = cat.name.toLowerCase();
          if (oldKey in categoryMapping) {
            categoryIdMap[oldKey] = cat._id;
          }
        }
      }

      // Migrate events for this couple
      const events = await ctx.db
        .query('events')
        .withIndex('by_couple', q => q.eq('coupleId', couple._id))
        .collect();

      for (const event of events) {
        // Check if event has old category field
        if ('category' in event && typeof event.category === 'string') {
          const categoryId = categoryIdMap[event.category];
          if (categoryId) {
            // Only set categoryId, old category field will be ignored
            await ctx.db.patch(event._id, {
              categoryId: categoryId as any,
            } as any);
            migratedEvents++;
          }
        }
      }

      // Migrate weekly events for this couple
      const weeklyEvents = await ctx.db
        .query('weeklyEvents')
        .withIndex('by_couple', q => q.eq('coupleId', couple._id))
        .collect();

      for (const weeklyEvent of weeklyEvents) {
        // Check if event has old category field
        if ('category' in weeklyEvent && typeof weeklyEvent.category === 'string') {
          const categoryId = categoryIdMap[weeklyEvent.category];
          if (categoryId) {
            // Only set categoryId, old category field will be ignored
            await ctx.db.patch(weeklyEvent._id, {
              categoryId: categoryId as any,
            } as any);
            migratedWeeklyEvents++;
          }
        }
      }
    }

    return {
      success: true,
      createdCategories,
      migratedEvents,
      migratedWeeklyEvents,
      totalCouples: couples.length,
    };
  },
});
