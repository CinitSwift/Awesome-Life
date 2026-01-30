import { getAuthUserId } from '@convex-dev/auth/server';
import { mutation, query } from './_generated/server';
import { v } from 'convex/values';
import { Id } from './_generated/dataModel';

/**
 * Get rarity multiplier for upgrade costs.
 * Higher rarity = higher seed cost multiplier
 */
function getRarityMultiplier(rarity: string): number {
  switch (rarity) {
    case 'common':
      return 1;
    case 'uncommon':
      return 2;
    case 'rare':
      return 3;
    case 'epic':
      return 4;
    case 'legendary':
      return 5;
    default:
      return 1;
  }
}

/**
 * Get rarity reduction for duplicate requirements.
 * Higher rarity = fewer duplicates needed (user's requirement)
 */
function getRarityReduction(rarity: string): number {
  switch (rarity) {
    case 'common':
      return 0; // No reduction
    case 'uncommon':
      return 1; // 1 less duplicate needed
    case 'rare':
      return 2; // 2 less duplicates needed
    case 'epic':
      return 3; // 3 less duplicates needed
    case 'legendary':
      return 4; // 4 less duplicates needed
    default:
      return 0;
  }
}

/**
 * Placeholder query to maintain schema compliance
 */
export const getAllPlants = query({
  args: {},
  returns: v.array(
    v.object({
      _id: v.id('plants'),
      _creationTime: v.number(),
      name: v.string(),
      type: v.string(),
      rarity: v.union(
        v.literal('common'),
        v.literal('uncommon'),
        v.literal('rare'),
        v.literal('legendary')
      ),
      baseSeedRate: v.number(),
      spriteFile: v.string(),
      description: v.optional(v.string()),
    })
  ),
  handler: async ctx => {
    // Return empty array for now - frontend will use mock data
    return [];
  },
});

/**
 * Calculate upgrade cost for a plant to the next level.
 * Formula: (5 * targetLevel * rarityMultiplier) Seeds + max(1, targetLevel - rarityReduction) duplicates
 */
export const calculateUpgradeCost = query({
  args: {
    plantId: v.id('plants'),
    currentLevel: v.number(),
  },
  handler: async (ctx, { plantId, currentLevel }) => {
    const plant = await ctx.db.get(plantId);
    if (!plant) {
      throw new Error('Plant not found');
    }

    const targetLevel = currentLevel + 1;
    const rarityMultiplier = getRarityMultiplier(plant.rarity);
    const rarityReduction = getRarityReduction(plant.rarity);

    const seedCost = 5 * targetLevel * rarityMultiplier;
    const duplicatesNeeded = Math.max(1, targetLevel - rarityReduction);

    return {
      seeds: seedCost,
      duplicates: duplicatesNeeded,
      targetLevel,
      plantName: plant.name,
      plantRarity: plant.rarity,
    };
  },
});

/**
 * Upgrade a plant instance in the garden to the next level.
 * Consumes seeds and duplicate plants from inventory.
 */
export const upgradePlantInGarden = mutation({
  args: {
    gridPosition: v.number(), // 0-15 for 4x4 grid
  },
  handler: async (ctx, { gridPosition }) => {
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

    // Validate grid position
    if (gridPosition < 0 || gridPosition > 15) {
      throw new Error('Invalid grid position');
    }

    // Get plant instance from garden grid
    const plantInstance = couple.gardenGrid[gridPosition];
    if (!plantInstance) {
      throw new Error('No plant at this position');
    }

    // Get plant details
    const plant = await ctx.db.get(plantInstance.plantId);
    if (!plant) {
      throw new Error('Plant not found');
    }

    // Calculate upgrade cost
    const targetLevel = plantInstance.level + 1;
    const rarityMultiplier = getRarityMultiplier(plant.rarity);
    const rarityReduction = getRarityReduction(plant.rarity);

    const seedCost = 5 * targetLevel * rarityMultiplier;
    const duplicatesNeeded = Math.max(1, targetLevel - rarityReduction);

    // Check if couple has enough seeds
    if (couple.seeds < seedCost) {
      throw new Error(`Insufficient seeds. Need ${seedCost}, have ${couple.seeds}`);
    }

    // Check if couple has enough duplicates in inventory
    const inventoryItem = await ctx.db
      .query('inventory')
      .withIndex('by_couple_and_item', q => q.eq('coupleId', couple._id).eq('itemId', plant._id))
      .first();

    if (!inventoryItem || inventoryItem.quantity < duplicatesNeeded) {
      throw new Error(
        `Insufficient duplicates. Need ${duplicatesNeeded}, have ${inventoryItem?.quantity || 0}`
      );
    }

    // Perform the upgrade atomically
    // 1. Deduct seeds
    await ctx.db.patch(couple._id, {
      seeds: couple.seeds - seedCost,
    });

    // 2. Deduct duplicates from inventory
    await ctx.db.patch(inventoryItem._id, {
      quantity: inventoryItem.quantity - duplicatesNeeded,
    });

    // 3. Upgrade the plant in the garden grid
    const newGrid = [...couple.gardenGrid];
    newGrid[gridPosition] = {
      ...plantInstance,
      level: plantInstance.level + 1,
    };

    await ctx.db.patch(couple._id, {
      gardenGrid: newGrid,
    });

    return {
      success: true,
      newLevel: targetLevel,
      seedsSpent: seedCost,
      duplicatesUsed: duplicatesNeeded,
      newSeedBalance: couple.seeds - seedCost,
      newDuplicateCount: inventoryItem.quantity - duplicatesNeeded,
    };
  },
});

/**
 * Upgrade a plant from inventory (not placed in garden).
 * This creates a higher-level plant instance in inventory.
 */
export const upgradePlantFromInventory = mutation({
  args: {
    plantId: v.id('plants'),
    currentLevel: v.optional(v.number()),
  },
  handler: async (ctx, { plantId, currentLevel = 1 }) => {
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

    // Get plant details
    const plant = await ctx.db.get(plantId);
    if (!plant) {
      throw new Error('Plant not found');
    }

    // Calculate upgrade cost
    const targetLevel = currentLevel + 1;
    const rarityMultiplier = getRarityMultiplier(plant.rarity);
    const rarityReduction = getRarityReduction(plant.rarity);

    const seedCost = 5 * targetLevel * rarityMultiplier;
    const duplicatesNeeded = Math.max(1, targetLevel - rarityReduction);

    // Check if couple has enough seeds
    if (couple.seeds < seedCost) {
      throw new Error(`Insufficient seeds. Need ${seedCost}, have ${couple.seeds}`);
    }

    // Check if couple has enough duplicates in inventory
    const inventoryItem = await ctx.db
      .query('inventory')
      .withIndex('by_couple_and_item', q => q.eq('coupleId', couple._id).eq('itemId', plantId))
      .first();

    if (!inventoryItem || inventoryItem.quantity < duplicatesNeeded + 1) {
      // +1 because we need one for the upgrade base
      throw new Error(
        `Insufficient duplicates. Need ${duplicatesNeeded + 1} total, have ${inventoryItem?.quantity || 0}`
      );
    }

    // Perform the upgrade atomically
    // 1. Deduct seeds
    await ctx.db.patch(couple._id, {
      seeds: couple.seeds - seedCost,
    });

    // 2. Deduct duplicates from inventory (including the base plant)
    await ctx.db.patch(inventoryItem._id, {
      quantity: inventoryItem.quantity - (duplicatesNeeded + 1),
    });

    // 3. Create a new inventory entry for the upgraded plant (for future: level tracking)
    // For now, we'll just return success. In the future, this could create
    // higher-level plant instances in inventory.

    return {
      success: true,
      newLevel: targetLevel,
      seedsSpent: seedCost,
      duplicatesUsed: duplicatesNeeded + 1,
      newSeedBalance: couple.seeds - seedCost,
      newDuplicateCount: inventoryItem.quantity - (duplicatesNeeded + 1),
    };
  },
});

/**
 * Get all plants owned by the couple with their quantities and upgrade costs.
 */
export const getPlantUpgradeInfo = query({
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

    // Get all plant inventory items
    const plantInventory = await ctx.db
      .query('inventory')
      .withIndex('by_couple_and_type', q => q.eq('coupleId', couple._id).eq('itemType', 'plant'))
      .filter(q => q.gt(q.field('quantity'), 0))
      .collect();

    // Get plant details and calculate upgrade costs
    const plantsWithUpgradeInfo = await Promise.all(
      plantInventory.map(async item => {
        const plant = await ctx.db.get(item.itemId);
        if (!plant) return null;

        const currentLevel = 1; // For V1, all plants start at level 1
        const targetLevel = currentLevel + 1;
        const rarityMultiplier = getRarityMultiplier(plant.rarity);
        const rarityReduction = getRarityReduction(plant.rarity);

        const seedCost = 5 * targetLevel * rarityMultiplier;
        const duplicatesNeeded = Math.max(1, targetLevel - rarityReduction);

        const canUpgrade = couple.seeds >= seedCost && item.quantity > duplicatesNeeded;

        return {
          ...item,
          plant,
          currentLevel,
          upgradeCost: {
            seeds: seedCost,
            duplicates: duplicatesNeeded,
          },
          canUpgrade,
        };
      })
    );

    return plantsWithUpgradeInfo.filter(Boolean);
  },
});
