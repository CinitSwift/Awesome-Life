import { getAuthUserId } from '@convex-dev/auth/server';
import { mutation, query } from './_generated/server';
import { v } from 'convex/values';
import { Id } from './_generated/dataModel';

/**
 * Get all active lootboxes with their reward details.
 */
export const getActiveLootboxes = query({
  args: {},
  handler: async ctx => {
    // Get all active lootboxes
    const lootboxes = await ctx.db
      .query('lootboxes')
      .withIndex('by_active', q => q.eq('isActive', true))
      .collect();

    // Get reward details for each lootbox
    const lootboxesWithRewards = await Promise.all(
      lootboxes.map(async lootbox => {
        const rewards = await ctx.db
          .query('lootboxRewards')
          .withIndex('by_lootbox', q => q.eq('lootboxId', lootbox._id))
          .collect();

        // Get item details for each reward
        const rewardsWithDetails = await Promise.all(
          rewards.map(async reward => {
            let item;
            if (reward.itemType === 'plant') {
              item = await ctx.db.get(reward.itemId as Id<'plants'>);
            } else {
              item = await ctx.db.get(reward.itemId as Id<'vanityItems'>);
            }

            return {
              ...reward,
              item,
            };
          })
        );

        return {
          ...lootbox,
          rewards: rewardsWithDetails,
        };
      })
    );

    return lootboxesWithRewards;
  },
});

/**
 * Get a specific lootbox with its reward details.
 */
export const getLootboxById = query({
  args: { lootboxId: v.id('lootboxes') },
  handler: async (ctx, { lootboxId }) => {
    const lootbox = await ctx.db.get(lootboxId);
    if (!lootbox) {
      return null;
    }

    const rewards = await ctx.db
      .query('lootboxRewards')
      .withIndex('by_lootbox', q => q.eq('lootboxId', lootboxId))
      .collect();

    // Get item details for each reward
    const rewardsWithDetails = await Promise.all(
      rewards.map(async reward => {
        let item;
        if (reward.itemType === 'plant') {
          item = await ctx.db.get(reward.itemId as Id<'plants'>);
        } else {
          item = await ctx.db.get(reward.itemId as Id<'vanityItems'>);
        }

        return {
          ...reward,
          item,
        };
      })
    );

    return {
      ...lootbox,
      rewards: rewardsWithDetails,
    };
  },
});

/**
 * Purchase and open a lootbox using the new table-based system.
 */
export const purchaseLootbox = mutation({
  args: { lootboxId: v.id('lootboxes') },
  handler: async (ctx, { lootboxId }) => {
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

    // Get lootbox details
    const lootbox = await ctx.db.get(lootboxId);
    if (!lootbox || !lootbox.isActive) {
      throw new Error('Lootbox not found or inactive');
    }

    // Check if user has enough currency
    const currentAmount = lootbox.currency === 'seeds' ? couple.seeds : couple.blooms;
    if (currentAmount < lootbox.cost) {
      throw new Error(`Insufficient ${lootbox.currency}`);
    }

    // Get all rewards for this lootbox
    const rewards = await ctx.db
      .query('lootboxRewards')
      .withIndex('by_lootbox', q => q.eq('lootboxId', lootboxId))
      .collect();

    if (rewards.length === 0) {
      throw new Error('No rewards configured for this lootbox');
    }

    // Select random reward based on drop chances
    const selectedReward = selectRandomReward(rewards);
    if (!selectedReward) {
      throw new Error('Failed to select reward');
    }

    // Get the actual item details
    let rewardItem;
    if (selectedReward.itemType === 'plant') {
      rewardItem = await ctx.db.get(selectedReward.itemId as Id<'plants'>);
    } else {
      rewardItem = await ctx.db.get(selectedReward.itemId as Id<'vanityItems'>);
    }

    if (!rewardItem) {
      throw new Error('Reward item not found');
    }

    // Deduct currency
    const updates: any = {};
    if (lootbox.currency === 'seeds') {
      updates.seeds = couple.seeds - lootbox.cost;
    } else {
      updates.blooms = couple.blooms - lootbox.cost;
    }

    await ctx.db.patch(couple._id, updates);

    // Add item to inventory
    const existingInventoryItem = await ctx.db
      .query('inventory')
      .withIndex('by_couple_and_item', q =>
        q.eq('coupleId', couple._id).eq('itemId', selectedReward.itemId)
      )
      .first();

    if (existingInventoryItem) {
      // Increase quantity if item already exists
      await ctx.db.patch(existingInventoryItem._id, {
        quantity: existingInventoryItem.quantity + 1,
      });
    } else {
      // Create new inventory item
      await ctx.db.insert('inventory', {
        coupleId: couple._id,
        itemType: selectedReward.itemType,
        itemId: selectedReward.itemId,
        quantity: 1,
        acquiredAt: Date.now(),
      });
    }

    // If it's a plant, add to discovered plants if new
    let isNewDiscovery = false;
    if (selectedReward.itemType === 'plant') {
      const plantId = selectedReward.itemId as Id<'plants'>;
      if (!couple.discoveredPlants.includes(plantId)) {
        isNewDiscovery = true;
        await ctx.db.patch(couple._id, {
          discoveredPlants: [...couple.discoveredPlants, plantId],
        });
      }
    }

    return {
      success: true,
      reward: rewardItem,
      rewardType: selectedReward.itemType,
      isNewDiscovery,
      lootboxName: lootbox.name,
      newBalance: {
        seeds: lootbox.currency === 'seeds' ? couple.seeds - lootbox.cost : couple.seeds,
        blooms: lootbox.currency === 'blooms' ? couple.blooms - lootbox.cost : couple.blooms,
      },
    };
  },
});

/**
 * Admin function to create a new lootbox.
 */
export const createLootbox = mutation({
  args: {
    name: v.string(),
    description: v.string(),
    cost: v.number(),
    currency: v.union(v.literal('seeds'), v.literal('blooms')),
  },
  handler: async (ctx, { name, description, cost, currency }) => {
    const lootboxId = await ctx.db.insert('lootboxes', {
      name,
      description,
      cost,
      currency,
      isActive: true,
      createdAt: Date.now(),
    });

    return lootboxId;
  },
});

/**
 * Admin function to add a reward to a lootbox.
 */
export const addLootboxReward = mutation({
  args: {
    lootboxId: v.id('lootboxes'),
    itemType: v.union(v.literal('plant'), v.literal('vanity')),
    itemId: v.union(v.id('plants'), v.id('vanityItems')),
    dropChance: v.number(),
  },
  handler: async (ctx, { lootboxId, itemType, itemId, dropChance }) => {
    const rewardId = await ctx.db.insert('lootboxRewards', {
      lootboxId,
      itemType,
      itemId,
      dropChance,
      createdAt: Date.now(),
    });

    return rewardId;
  },
});

/**
 * Admin function to initialize lootboxes with existing data.
 * This will be used to migrate from the old hardcoded system.
 */
export const initializeLootboxes = mutation({
  args: {},
  handler: async ctx => {
    // Check if lootboxes already exist
    const existingLootboxes = await ctx.db.query('lootboxes').collect();
    if (existingLootboxes.length > 0) {
      return { message: 'Lootboxes already initialized' };
    }

    // Create Standard Sprout lootbox
    const standardLootboxId = await ctx.db.insert('lootboxes', {
      name: 'Standard Sprout',
      description: 'A common lootbox containing various plant seeds and decorations.',
      cost: 50,
      currency: 'seeds',
      isActive: true,
      createdAt: Date.now(),
    });

    // Create Premium Bloom Crate lootbox
    const premiumLootboxId = await ctx.db.insert('lootboxes', {
      name: 'Premium Bloom Crate',
      description: 'A premium lootbox with rare plants and exclusive decorations.',
      cost: 3,
      currency: 'blooms',
      isActive: true,
      createdAt: Date.now(),
    });

    // Get all plants to populate rewards
    const allPlants = await ctx.db.query('plants').collect();

    // Add rewards for Standard Sprout (based on old rarity weights)
    for (const plant of allPlants) {
      let dropChance = 0;
      switch (plant.rarity) {
        case 'common':
          dropChance = 70;
          break;
        case 'uncommon':
          dropChance = 22;
          break;
        case 'rare':
          dropChance = 7;
          break;
        case 'epic':
          dropChance = 1;
          break;
        default:
          continue; // Skip legendary plants for standard lootbox
      }

      await ctx.db.insert('lootboxRewards', {
        lootboxId: standardLootboxId,
        itemType: 'plant',
        itemId: plant._id,
        dropChance,
        createdAt: Date.now(),
      });
    }

    // Add rewards for Premium Bloom Crate (based on old rarity weights)
    for (const plant of allPlants) {
      let dropChance = 0;
      switch (plant.rarity) {
        case 'uncommon':
          dropChance = 50;
          break;
        case 'rare':
          dropChance = 30;
          break;
        case 'epic':
          dropChance = 15;
          break;
        case 'legendary':
          dropChance = 5;
          break;
        default:
          continue; // Skip common plants for premium lootbox
      }

      await ctx.db.insert('lootboxRewards', {
        lootboxId: premiumLootboxId,
        itemType: 'plant',
        itemId: plant._id,
        dropChance,
        createdAt: Date.now(),
      });
    }

    return {
      message: 'Lootboxes initialized successfully',
      standardLootboxId,
      premiumLootboxId,
    };
  },
});

// Helper functions

/**
 * Select a random reward based on drop chances.
 */
function selectRandomReward(rewards: any[]): any {
  // Calculate total drop chance
  const totalChance = rewards.reduce((sum, reward) => sum + reward.dropChance, 0);

  // Generate random number between 0 and total
  const random = Math.random() * totalChance;

  // Find the selected reward
  let cumulative = 0;
  for (const reward of rewards) {
    cumulative += reward.dropChance;
    if (random <= cumulative) {
      return reward;
    }
  }

  // Fallback to first reward if something goes wrong
  return rewards[0];
}
