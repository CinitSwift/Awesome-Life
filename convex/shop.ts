import { getAuthUserId } from '@convex-dev/auth/server';
import { mutation, query } from './_generated/server';
import { v } from 'convex/values';
import { Id } from './_generated/dataModel';

/**
 * Get today's daily shop items.
 * Returns the shop items for the current date, generating them if they don't exist.
 */
export const getDailyShop = query({
  args: {},
  handler: async ctx => {
    const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD format

    // Check if shop items already exist for today
    let shopItems = await ctx.db
      .query('shopItems')
      .withIndex('by_date', q => q.eq('date', today))
      .first();

    // If no shop items exist for today, return empty and let client handle generation
    if (!shopItems) {
      return {
        date: today,
        items: [],
        isGenerating: false,
      };
    }

    // Fetch full item details
    const itemsWithDetails = await Promise.all(
      shopItems.items.map(async item => {
        if (item.itemType === 'plant') {
          const plant = await ctx.db.get(item.itemId);
          return {
            ...item,
            item: plant,
          };
        } else {
          const vanityItem = await ctx.db.get(item.itemId);
          return {
            ...item,
            item: vanityItem,
          };
        }
      })
    );

    return {
      date: today,
      items: itemsWithDetails,
      isGenerating: false,
    };
  },
});

/**
 * Internal function to generate daily shop items
 */
async function generateDailyShopInternal(
  ctx: any,
  args: { date: string }
): Promise<Id<'shopItems'>> {
  const { date } = args;
  // Check if shop items already exist for this date
  const existingShop = await ctx.db
    .query('shopItems')
    .withIndex('by_date', (q: any) => q.eq('date', date))
    .first();

  if (existingShop) {
    return existingShop._id;
  }

  // Get all available plants and vanity items
  const allPlants = await ctx.db.query('plants').collect();
  const allVanityItems = await ctx.db.query('vanityItems').collect();

  // Create deterministic random selection based on date
  const seed = hashCode(date);
  const rng = seedRandom(seed);

  // Select 3 plants/decorations for the top row
  const plantItems = [];
  const selectedPlantIndices = new Set<number>();
  while (plantItems.length < 3 && selectedPlantIndices.size < allPlants.length) {
    const index = Math.floor(rng() * allPlants.length);
    if (!selectedPlantIndices.has(index)) {
      selectedPlantIndices.add(index);
      const plant = allPlants[index];
      const price = getPlantPrice(plant.rarity);
      plantItems.push({
        itemType: 'plant' as const,
        itemId: plant._id,
        price,
        currency: 'seeds' as const,
      });
    }
  }

  // Select 3 vanity items for the bottom row
  const vanityItems = [];
  const selectedVanityIndices = new Set<number>();
  while (vanityItems.length < 3 && selectedVanityIndices.size < allVanityItems.length) {
    const index = Math.floor(rng() * allVanityItems.length);
    if (!selectedVanityIndices.has(index)) {
      selectedVanityIndices.add(index);
      const vanityItem = allVanityItems[index];
      const isRareOrBetter = ['rare', 'legendary'].includes(vanityItem.rarity);
      const price = getVanityPrice(vanityItem.rarity);
      const currency = isRareOrBetter ? 'blooms' : 'seeds';

      vanityItems.push({
        itemType: 'vanity' as const,
        itemId: vanityItem._id,
        price,
        currency: currency as 'seeds' | 'blooms',
      });
    }
  }

  // Create the shop items document
  const shopId = await ctx.db.insert('shopItems', {
    date,
    items: [...plantItems, ...vanityItems],
    createdAt: Date.now(),
  });

  return shopId;
}

/**
 * Generate daily shop items for a specific date.
 * This is called automatically when getDailyShop doesn't find items for today.
 */
export const generateDailyShop = mutation({
  args: { date: v.string() },
  handler: generateDailyShopInternal,
});

/**
 * Purchase an item from the daily shop.
 */
export const purchaseShopItem = mutation({
  args: {
    itemType: v.union(v.literal('plant'), v.literal('vanity')),
    itemId: v.union(v.id('plants'), v.id('vanityItems')),
    price: v.number(),
    currency: v.union(v.literal('seeds'), v.literal('blooms')),
  },
  handler: async (ctx, { itemType, itemId, price, currency }) => {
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

    // Check if user has enough currency
    const currentAmount = currency === 'seeds' ? couple.seeds : couple.blooms;
    if (currentAmount < price) {
      throw new Error(`Insufficient ${currency}`);
    }

    // Verify the item is actually in today's shop
    const today = new Date().toISOString().split('T')[0];
    const todayShop = await ctx.db
      .query('shopItems')
      .withIndex('by_date', q => q.eq('date', today))
      .first();

    if (!todayShop) {
      throw new Error('No shop available today');
    }

    const shopItem = todayShop.items.find(
      item => item.itemType === itemType && item.itemId === itemId && item.price === price
    );

    if (!shopItem) {
      throw new Error("Item not found in today's shop");
    }

    // Deduct currency
    const updates: any = {};
    if (currency === 'seeds') {
      updates.seeds = couple.seeds - price;
    } else {
      updates.blooms = couple.blooms - price;
    }

    await ctx.db.patch(couple._id, updates);

    // Add item to inventory
    const existingInventoryItem = await ctx.db
      .query('inventory')
      .withIndex('by_couple_and_item', q => q.eq('coupleId', couple._id).eq('itemId', itemId))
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
        itemType,
        itemId,
        quantity: 1,
        acquiredAt: Date.now(),
      });
    }

    // If it's a plant, add to discovered plants
    if (itemType === 'plant') {
      const plantId = itemId as Id<'plants'>;
      if (!couple.discoveredPlants.includes(plantId)) {
        await ctx.db.patch(couple._id, {
          discoveredPlants: [...couple.discoveredPlants, plantId],
        });
      }
    }

    return {
      success: true,
      newBalance: {
        seeds: currency === 'seeds' ? couple.seeds - price : couple.seeds,
        blooms: currency === 'blooms' ? couple.blooms - price : couple.blooms,
      },
    };
  },
});

/**
 * @deprecated Use lootboxes:purchaseLootbox instead. This function is kept for backward compatibility.
 * Purchase and open a loot box using the legacy system.
 */
export const purchaseLootBox = mutation({
  args: {
    lootBoxType: v.union(v.literal('standard'), v.literal('premium')),
  },
  handler: async (ctx, { lootBoxType }) => {
    throw new Error('Legacy lootbox system deprecated. Use lootboxes:purchaseLootbox instead.');
  },
});

/**
 * @deprecated Use lootboxes:getActiveLootboxes instead. This function is kept for backward compatibility.
 * Get the available loot box types and their costs.
 */
export const getLootBoxInfo = query({
  args: {},
  handler: async ctx => {
    // Return basic info for backward compatibility, but encourage migration
    return {
      standard: {
        name: 'Standard Sprout',
        cost: 50,
        currency: 'seeds' as const,
        description: 'Deprecated: Use new lootbox system',
      },
      premium: {
        name: 'Premium Bloom Crate',
        cost: 3,
        currency: 'blooms' as const,
        description: 'Deprecated: Use new lootbox system',
      },
    };
  },
});

// Helper functions

/**
 * Simple hash function for string to create deterministic seeds
 */
function hashCode(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return Math.abs(hash);
}

/**
 * Seeded random number generator
 */
function seedRandom(seed: number) {
  let x = Math.sin(seed) * 10000;
  return function () {
    x = Math.sin(x) * 10000;
    return x - Math.floor(x);
  };
}

/**
 * Get plant price based on rarity
 */
function getPlantPrice(rarity: string): number {
  switch (rarity) {
    case 'common':
      return 25;
    case 'uncommon':
      return 50;
    case 'rare':
      return 100;
    case 'epic':
      return 200;
    case 'legendary':
      return 500;
    default:
      return 25;
  }
}

/**
 * Get vanity item price based on rarity
 */
function getVanityPrice(rarity: string): number {
  switch (rarity) {
    case 'common':
      return 30; // Seeds
    case 'uncommon':
      return 60; // Seeds
    case 'rare':
      return 2; // Blooms
    case 'legendary':
      return 5; // Blooms
    default:
      return 30;
  }
}

/**
 * @deprecated This function is no longer used with the new lootbox system.
 * Select a random rarity based on weighted percentages
 */
function getRandomRarity(weights: { [key: string]: number }): string {
  // Kept for backward compatibility, but no longer used
  return 'common';
}
