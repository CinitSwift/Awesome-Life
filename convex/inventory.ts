import { getAuthUserId } from '@convex-dev/auth/server';
import { query } from './_generated/server';
import { v } from 'convex/values';

/**
 * Get the current user's inventory with full item details.
 * Returns both owned items and all discoverable items (for plant selection).
 */
export const getUserInventory = query({
  args: {},
  returns: v.array(
    v.object({
      _id: v.union(v.id('inventory'), v.string()),
      _creationTime: v.number(),
      coupleId: v.id('couples'),
      itemType: v.literal('plant'),
      itemId: v.id('plants'),
      quantity: v.number(),
      acquiredAt: v.number(),
      plant: v.object({
        _id: v.id('plants'),
        _creationTime: v.number(),
        name: v.string(),
        type: v.union(
          v.literal('flower'),
          v.literal('plant'),
          v.literal('tree'),
          v.literal('animal'),
          v.literal('decoration')
        ),
        rarity: v.union(
          v.literal('common'),
          v.literal('uncommon'),
          v.literal('rare'),
          v.literal('epic'),
          v.literal('legendary')
        ),
        spriteFile: v.string(),
        description: v.string(),
      }),
      isOwned: v.boolean(),
      isDiscovered: v.boolean(),
      isLocked: v.boolean(),
      currentLevel: v.optional(v.number()),
    })
  ),
  handler: async ctx => {
    // Get current user and couple
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error('Not authenticated');
    }

    const user = await ctx.db.get(userId);
    if (!user) {
      throw new Error('User not found');
    }

    if (!user.coupleId) {
      throw new Error('User not in a couple');
    }

    const couple = await ctx.db.get(user.coupleId);
    if (!couple) {
      throw new Error('Couple not found');
    }

    // Get all inventory items for this couple
    const inventoryItems = await ctx.db
      .query('inventory')
      .withIndex('by_couple', q => q.eq('coupleId', couple._id))
      .collect();

    // Get all plants and their details
    const allPlants = await ctx.db.query('plants').collect();

    // Create inventory with plant details
    const inventoryWithDetails = await Promise.all(
      allPlants.map(async plant => {
        const inventoryItem = inventoryItems.find(
          item => item.itemType === 'plant' && item.itemId === plant._id
        );

        const isOwned = Boolean(inventoryItem && inventoryItem.quantity > 0);
        const isDiscovered = couple.discoveredPlants.includes(plant._id);

        return {
          _id: inventoryItem?._id || `virtual_${plant._id}`,
          _creationTime: inventoryItem?._creationTime || 0,
          coupleId: couple._id,
          itemType: 'plant' as const,
          itemId: plant._id,
          quantity: inventoryItem?.quantity || 0,
          acquiredAt: inventoryItem?.acquiredAt || 0,
          plant,
          isOwned,
          isDiscovered,
          isLocked: !isDiscovered,
          currentLevel: 1, // Plants start at level 1
        };
      })
    );

    return inventoryWithDetails;
  },
});

/**
 * Get only the plants available for planting (owned with quantity > 0).
 */
export const getAvailablePlantsForPlanting = query({
  args: {},
  handler: async ctx => {
    // Get current user and couple
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error('Not authenticated');
    }

    const user = await ctx.db.get(userId);
    if (!user) {
      throw new Error('User not found');
    }

    if (!user.coupleId) {
      throw new Error('User not in a couple');
    }

    // Get only plant inventory items with quantity > 0
    const plantInventoryItems = await ctx.db
      .query('inventory')
      .withIndex('by_couple_and_type', q =>
        q.eq('coupleId', user.coupleId!).eq('itemType', 'plant')
      )
      .filter(q => q.gt(q.field('quantity'), 0))
      .collect();

    // Get plant details for each inventory item
    const plantsWithDetails = await Promise.all(
      plantInventoryItems.map(async item => {
        const plant = await ctx.db.get(item.itemId);
        return {
          ...item,
          plant,
        };
      })
    );

    return plantsWithDetails;
  },
});

/**
 * Get all discovered plants for collection display.
 */
export const getDiscoveredPlants = query({
  args: {},
  handler: async ctx => {
    // Get current user and couple
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error('Not authenticated');
    }

    const user = await ctx.db.get(userId);
    if (!user) {
      throw new Error('User not found');
    }

    if (!user.coupleId) {
      throw new Error('User not in a couple');
    }

    const couple = await ctx.db.get(user.coupleId);
    if (!couple) {
      throw new Error('Couple not found');
    }

    // Get details for all discovered plants
    const discoveredPlantsDetails = await Promise.all(
      couple.discoveredPlants.map(async plantId => {
        const plant = await ctx.db.get(plantId);
        return plant;
      })
    );

    return discoveredPlantsDetails.filter(Boolean); // Remove any null results
  },
});
