import { getAuthUserId } from '@convex-dev/auth/server';
import { mutation, query } from './_generated/server';
import { v } from 'convex/values';
import { initializeDefaultCategories } from './categories';

/**
 * Create a new couple (for solo users or new partnerships)
 */
export const createCouple = mutation({
  args: {
    partnerBId: v.optional(v.id('users')),
  },
  returns: v.id('couples'),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error('Not authenticated');
    }

    // Check if user already has a couple
    const user = await ctx.db.get(userId);
    if (!user) {
      throw new Error('User not found');
    }
    if (user.coupleId) {
      throw new Error('User already has a couple');
    }

    // Create initial 4x4 garden grid (16 slots, all empty initially)
    const gardenGrid = Array(16).fill(null);

    // Create couple with starter pack
    const coupleId = await ctx.db.insert('couples', {
      partnerAId: userId,
      partnerBId: args.partnerBId,
      seeds: 25, // Starter pack seeds
      blooms: 0,
      gardenGrid,
      stonesRemaining: 5, // 5 random stones to start
      lastPassiveUpdate: Date.now(),
      createdAt: Date.now(),
      // Initialize prestige fields
      prestigeLevel: 0, // No prestige yet
      prestigeBonus: 0, // No bonus yet
      discoveredPlants: [], // No plants discovered yet
    });

    // Update user to reference the couple
    await ctx.db.patch(userId, {
      coupleId,
    });

    // If there's a partner, update them too
    if (args.partnerBId) {
      await ctx.db.patch(args.partnerBId, {
        coupleId,
      });
    }

    // Initialize default categories for the couple
    await initializeDefaultCategories(ctx, { coupleId });

    return coupleId;
  },
});

/**
 * Generate and return a join code for inviting a partner
 */
export const generateJoinCode = mutation({
  args: {},
  returns: v.string(),
  handler: async ctx => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error('Not authenticated');
    }

    const user = await ctx.db.get(userId);
    if (!user) {
      throw new Error('User not found');
    }
    if (!user.coupleId) {
      throw new Error('User is not in a couple');
    }

    const couple = await ctx.db.get(user.coupleId);
    if (!couple) {
      throw new Error('Couple not found');
    }

    // Check if couple already has both partners
    if (couple.partnerBId) {
      throw new Error('Couple already has two partners');
    }

    // Generate a simple join code (in production, use a more secure method)
    const joinCode = `FLORA-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
    const expiry = Date.now() + 24 * 60 * 60 * 1000; // 24 hours

    await ctx.db.patch(user.coupleId, {
      joinCode,
      joinCodeExpiry: expiry,
    });

    return joinCode;
  },
});

/**
 * Join a couple using a join code
 */
export const joinWithCode = mutation({
  args: {
    joinCode: v.string(),
  },
  returns: v.id('couples'),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error('Not authenticated');
    }

    const user = await ctx.db.get(userId);
    if (!user) {
      throw new Error('User not found');
    }
    if (user.coupleId) {
      throw new Error('User already has a couple');
    }

    // Find couple with this join code
    const couple = await ctx.db
      .query('couples')
      .withIndex('by_join_code', q => q.eq('joinCode', args.joinCode))
      .first();

    if (!couple) {
      throw new Error('Invalid join code');
    }

    if (couple.joinCodeExpiry && couple.joinCodeExpiry < Date.now()) {
      throw new Error('Join code has expired');
    }

    if (couple.partnerBId) {
      throw new Error('This couple already has two partners');
    }

    // Add user as partner B
    await ctx.db.patch(couple._id, {
      partnerBId: userId,
      joinCode: undefined, // Clear the join code
      joinCodeExpiry: undefined,
    });

    // Update user to reference the couple
    await ctx.db.patch(userId, {
      coupleId: couple._id,
    });

    return couple._id;
  },
});

/**
 * Get current user's couple information
 */
export const getCurrentCouple = query({
  args: {},
  returns: v.union(
    v.null(),
    v.object({
      _id: v.id('couples'),
      _creationTime: v.number(),
      partnerAId: v.optional(v.id('users')),
      partnerBId: v.optional(v.id('users')),
      seeds: v.number(),
      blooms: v.number(),
      gardenGrid: v.array(
        v.union(
          v.null(),
          v.object({
            plantId: v.id('plants'),
            level: v.number(),
            placedAt: v.number(),
          })
        )
      ),
      stonesRemaining: v.number(),
      lastPassiveUpdate: v.number(),
      joinCode: v.optional(v.string()),
      joinCodeExpiry: v.optional(v.number()),
      createdAt: v.number(),
      prestigeLevel: v.number(),
      prestigeBonus: v.number(),
      discoveredPlants: v.array(v.id('plants')),
    })
  ),
  handler: async ctx => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return null;
    }

    const user = await ctx.db.get(userId);
    if (!user || !user.coupleId) {
      return null;
    }

    const couple = await ctx.db.get(user.coupleId);
    return couple;
  },
});

/**
 * Get the current user's join code, generating one if it doesn't exist
 */
export const getCurrentUserJoinCode = mutation({
  args: {},
  returns: v.string(),
  handler: async ctx => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error('Not authenticated');
    }

    const user = await ctx.db.get(userId);
    if (!user || !user.coupleId) {
      throw new Error('User does not have a couple account');
    }

    const couple = await ctx.db.get(user.coupleId);
    if (!couple) {
      throw new Error('Couple not found');
    }

    // Check if couple already has a partner
    if (couple.partnerBId) {
      throw new Error('User already has a partner');
    }

    // Check if there's an existing valid join code
    if (couple.joinCode && couple.joinCodeExpiry && couple.joinCodeExpiry > Date.now()) {
      return couple.joinCode;
    }

    // Generate a new join code
    const joinCode = `FLORA-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
    const expiry = Date.now() + 24 * 60 * 60 * 1000; // 24 hours

    await ctx.db.patch(user.coupleId, {
      joinCode,
      joinCodeExpiry: expiry,
    });

    return joinCode;
  },
});

/**
 * Look up a user by their join code and return their display name
 */
export const lookupUserByJoinCode = query({
  args: {
    joinCode: v.string(),
  },
  returns: v.union(
    v.null(),
    v.object({
      displayName: v.string(),
      userId: v.id('users'),
    })
  ),
  handler: async (ctx, args) => {
    // Find couple with this join code
    const couple = await ctx.db
      .query('couples')
      .withIndex('by_join_code', q => q.eq('joinCode', args.joinCode))
      .first();

    if (!couple) {
      return null;
    }

    // Check if code is expired
    if (couple.joinCodeExpiry && couple.joinCodeExpiry < Date.now()) {
      return null;
    }

    // Check if couple already has both partners
    if (couple.partnerBId) {
      return null;
    }

    // Get the partner A user info
    if (!couple.partnerAId) {
      return null;
    }

    const user = await ctx.db.get(couple.partnerAId);
    if (!user || !user.displayName) {
      return null;
    }

    return {
      displayName: user.displayName,
      userId: couple.partnerAId,
    };
  },
});

/**
 * Get current user's couple information with populated garden plant details
 */
export const getCurrentCoupleWithGardenDetails = query({
  args: {},
  returns: v.union(
    v.null(),
    v.object({
      _id: v.id('couples'),
      _creationTime: v.number(),
      partnerAId: v.optional(v.id('users')),
      partnerBId: v.optional(v.id('users')),
      seeds: v.number(),
      blooms: v.number(),
      gardenGrid: v.array(
        v.union(
          v.null(),
          v.object({
            plantId: v.id('plants'),
            level: v.number(),
            placedAt: v.number(),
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
          })
        )
      ),
      stonesRemaining: v.number(),
      lastPassiveUpdate: v.number(),
      joinCode: v.optional(v.string()),
      joinCodeExpiry: v.optional(v.number()),
      createdAt: v.number(),
      prestigeLevel: v.number(),
      prestigeBonus: v.number(),
      discoveredPlants: v.array(v.id('plants')),
    })
  ),
  handler: async ctx => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return null;
    }

    const user = await ctx.db.get(userId);
    if (!user || !user.coupleId) {
      return null;
    }

    const couple = await ctx.db.get(user.coupleId);
    if (!couple) {
      return null;
    }

    // Populate plant details for each plant in the garden grid
    const populatedGardenGrid = await Promise.all(
      couple.gardenGrid.map(async cell => {
        if (!cell || typeof cell !== 'object' || !('plantId' in cell)) {
          return null;
        }

        const plant = await ctx.db.get(cell.plantId);
        if (!plant) {
          // Handle case where plant was deleted
          return null;
        }

        return {
          ...cell,
          plant,
        };
      })
    );

    return {
      ...couple,
      gardenGrid: populatedGardenGrid,
    };
  },
});

/**
 * Get partner information with display names for the current user's couple
 */
export const getPartnerInfo = query({
  args: {},
  returns: v.union(
    v.null(),
    v.object({
      currentUser: v.object({
        id: v.id('users'),
        displayName: v.string(),
        role: v.union(v.literal('partnerA'), v.literal('partnerB')),
      }),
      partner: v.union(
        v.null(),
        v.object({
          id: v.id('users'),
          displayName: v.string(),
          role: v.union(v.literal('partnerA'), v.literal('partnerB')),
        })
      ),
    })
  ),
  handler: async ctx => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return null;
    }

    const user = await ctx.db.get(userId);
    if (!user || !user.coupleId || !user.displayName) {
      return null;
    }

    const couple = await ctx.db.get(user.coupleId);
    if (!couple) {
      return null;
    }

    // Determine current user's role
    const currentUserRole = couple.partnerAId === userId ? 'partnerA' : 'partnerB';

    // Get partner information
    let partner = null;
    if (couple.partnerAId && couple.partnerBId) {
      const partnerId = currentUserRole === 'partnerA' ? couple.partnerBId : couple.partnerAId;
      const partnerUser = await ctx.db.get(partnerId);

      if (partnerUser && partnerUser.displayName) {
        partner = {
          id: partnerId,
          displayName: partnerUser.displayName,
          role: currentUserRole === 'partnerA' ? ('partnerB' as const) : ('partnerA' as const),
        };
      }
    }

    return {
      currentUser: {
        id: userId,
        displayName: user.displayName,
        role: currentUserRole as 'partnerA' | 'partnerB',
      },
      partner,
    };
  },
});

/**
 * Calculate the seed cost for next prestige level
 */
export const getPrestigeCost = query({
  args: {},
  returns: v.union(v.null(), v.number()),
  handler: async ctx => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return null;
    }

    const user = await ctx.db.get(userId);
    if (!user || !user.coupleId) {
      return null;
    }

    const couple = await ctx.db.get(user.coupleId);
    if (!couple) {
      return null;
    }

    // Calculate cost: 1000 * (3.5 ^ prestigeLevel)
    const baseCost = 1000;
    const multiplier = 3.5;
    const cost = Math.floor(baseCost * Math.pow(multiplier, couple.prestigeLevel));

    return cost;
  },
});

/**
 * Check if the user can afford to prestige
 */
export const canAffordPrestige = query({
  args: {},
  returns: v.boolean(),
  handler: async ctx => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return false;
    }

    const user = await ctx.db.get(userId);
    if (!user || !user.coupleId) {
      return false;
    }

    const couple = await ctx.db.get(user.coupleId);
    if (!couple) {
      return false;
    }

    // Calculate cost
    const baseCost = 1000;
    const multiplier = 3.5;
    const cost = Math.floor(baseCost * Math.pow(multiplier, couple.prestigeLevel));

    return couple.seeds >= cost;
  },
});

/**
 * Prestige to the next season - resets garden but preserves discovered plants
 */
export const prestigeToNextSeason = mutation({
  args: {},
  returns: v.object({
    newSeasonLevel: v.number(),
    seedsSpent: v.number(),
    plantsPreserved: v.array(v.id('plants')),
    newBonus: v.number(),
  }),
  handler: async ctx => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error('Not authenticated');
    }

    const user = await ctx.db.get(userId);
    if (!user || !user.coupleId) {
      throw new Error('User does not have a couple account');
    }

    const couple = await ctx.db.get(user.coupleId);
    if (!couple) {
      throw new Error('Couple not found');
    }

    // Calculate prestige cost
    const baseCost = 1000;
    const multiplier = 3.5;
    const cost = Math.floor(baseCost * Math.pow(multiplier, couple.prestigeLevel));

    if (couple.seeds < cost) {
      throw new Error(`Not enough seeds. Need ${cost}, have ${couple.seeds}`);
    }

    // Calculate new values
    const newSeasonLevel = couple.prestigeLevel + 1;
    const newBonus = couple.prestigeBonus + 10; // +10% per season
    const plantsToPreserve = [...couple.discoveredPlants]; // Copy array

    // Reset garden and update couple
    await ctx.db.patch(user.coupleId, {
      prestigeLevel: newSeasonLevel,
      prestigeBonus: newBonus,
      seeds: couple.seeds - cost, // Subtract prestige cost
      gardenGrid: Array(16).fill(null), // Clear garden
      stonesRemaining: 5, // Reset stones
    });

    // Add discovered plants back to inventory (1 of each)
    for (const plantId of plantsToPreserve) {
      // Check if plant already exists in inventory
      const existingInventory = await ctx.db
        .query('inventory')
        .withIndex('by_couple_and_item', q =>
          q.eq('coupleId', user.coupleId!).eq('itemId', plantId)
        )
        .first();

      if (existingInventory) {
        // Increment existing quantity
        await ctx.db.patch(existingInventory._id, {
          quantity: existingInventory.quantity + 1,
        });
      } else {
        // Create new inventory entry
        await ctx.db.insert('inventory', {
          coupleId: user.coupleId,
          itemType: 'plant',
          itemId: plantId,
          quantity: 1,
          acquiredAt: Date.now(),
        });
      }
    }

    return {
      newSeasonLevel,
      seedsSpent: cost,
      plantsPreserved: plantsToPreserve,
      newBonus,
    };
  },
});

/**
 * Add a plant to the discovered plants collection
 */
export const addDiscoveredPlant = mutation({
  args: {
    plantId: v.id('plants'),
  },
  returns: v.boolean(),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error('Not authenticated');
    }

    const user = await ctx.db.get(userId);
    if (!user || !user.coupleId) {
      throw new Error('User does not have a couple account');
    }

    const couple = await ctx.db.get(user.coupleId);
    if (!couple) {
      throw new Error('Couple not found');
    }

    // Check if plant is already discovered
    if (couple.discoveredPlants.includes(args.plantId)) {
      return false; // Already discovered
    }

    // Add to discovered plants
    await ctx.db.patch(user.coupleId, {
      discoveredPlants: [...couple.discoveredPlants, args.plantId],
    });

    return true; // Newly discovered
  },
});

/**
 * Get all discovered plants for the current user's couple
 */
export const getDiscoveredPlants = query({
  args: {},
  returns: v.array(v.id('plants')),
  handler: async ctx => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return [];
    }

    const user = await ctx.db.get(userId);
    if (!user || !user.coupleId) {
      return [];
    }

    const couple = await ctx.db.get(user.coupleId);
    if (!couple) {
      return [];
    }

    return couple.discoveredPlants;
  },
});

/**
 * Calculate the total value of plants in a garden for liquidation refund
 */
async function calculateGardenValue(ctx: any, gardenGrid: any[]): Promise<number> {
  let totalValue = 0;

  for (const cell of gardenGrid) {
    if (cell && typeof cell === 'object' && 'plantId' in cell) {
      const plant = await ctx.db.get(cell.plantId);
      if (!plant) continue;

      // Base purchase price based on rarity
      let basePrice = 0;
      switch (plant.rarity) {
        case 'common':
          basePrice = 25;
          break;
        case 'uncommon':
          basePrice = 50;
          break;
        case 'rare':
          basePrice = 100;
          break;
        case 'epic':
          basePrice = 200;
          break;
        case 'legendary':
          basePrice = 500;
          break;
      }

      // Add upgrade costs for each level
      const level = cell.level || 1;
      const rarityMultiplier = getRarityMultiplier(plant.rarity);
      let upgradeCost = 0;

      for (let i = 1; i < level; i++) {
        upgradeCost += 5 * (i + 1) * rarityMultiplier;
      }

      totalValue += basePrice + upgradeCost;
    }
  }

  return totalValue;
}

/**
 * Get rarity multiplier for upgrade costs (copied from plants.ts for consistency)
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
 * Link with a partner using their join code
 */
export const linkWithPartner = mutation({
  args: {
    joinCode: v.string(),
  },
  returns: v.object({
    newCoupleId: v.id('couples'),
    refundAmount: v.number(),
    mergedSeeds: v.number(),
    mergedBlooms: v.number(),
  }),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error('Not authenticated');
    }

    const user = await ctx.db.get(userId);
    if (!user || !user.coupleId) {
      throw new Error('User does not have a couple account');
    }

    const userCouple = await ctx.db.get(user.coupleId);
    if (!userCouple) {
      throw new Error('User couple not found');
    }

    // Check if user already has a partner
    if (userCouple.partnerBId) {
      throw new Error('User already has a partner');
    }

    // Find the partner's couple by join code
    const partnerCouple = await ctx.db
      .query('couples')
      .withIndex('by_join_code', q => q.eq('joinCode', args.joinCode))
      .first();

    if (!partnerCouple) {
      throw new Error('Invalid join code');
    }

    if (partnerCouple.joinCodeExpiry && partnerCouple.joinCodeExpiry < Date.now()) {
      throw new Error('Join code has expired');
    }

    if (partnerCouple.partnerBId) {
      throw new Error('This couple already has two partners');
    }

    if (!partnerCouple.partnerAId) {
      throw new Error('Invalid couple configuration');
    }

    // Cannot link with yourself
    if (partnerCouple.partnerAId === userId) {
      throw new Error('Cannot link with yourself');
    }

    // Calculate 50% refund from both gardens
    const userGardenValue = await calculateGardenValue(ctx, userCouple.gardenGrid);
    const partnerGardenValue = await calculateGardenValue(ctx, partnerCouple.gardenGrid);
    const gardenRefund = Math.floor((userGardenValue + partnerGardenValue) * 0.5);

    // Combine resources
    const combinedSeeds = userCouple.seeds + partnerCouple.seeds + gardenRefund;
    const combinedBlooms = userCouple.blooms + partnerCouple.blooms;

    // Merge discovered plants from both accounts
    const discoveredPlantsSet = new Set([
      ...userCouple.discoveredPlants,
      ...partnerCouple.discoveredPlants,
    ]);
    const mergedDiscoveredPlants = Array.from(discoveredPlantsSet);

    // Update the partner's couple to include this user as partner B
    await ctx.db.patch(partnerCouple._id, {
      partnerBId: userId,
      seeds: combinedSeeds,
      blooms: combinedBlooms,
      gardenGrid: Array(16).fill(null), // Fresh garden
      stonesRemaining: 5, // New stones
      discoveredPlants: mergedDiscoveredPlants,
      joinCode: undefined, // Clear the join code
      joinCodeExpiry: undefined,
    });

    // Update this user to reference the partner's couple
    await ctx.db.patch(userId, {
      coupleId: partnerCouple._id,
    });

    // Merge productivity data
    // 1. Merge weekly events (keep both users' events)
    const userWeeklyEvents = await ctx.db
      .query('weeklyEvents')
      .withIndex('by_couple', q => q.eq('coupleId', userCouple._id))
      .collect();

    for (const event of userWeeklyEvents) {
      await ctx.db.patch(event._id, {
        coupleId: partnerCouple._id,
      });
    }

    // 2. Merge one-off events
    const userEvents = await ctx.db
      .query('events')
      .withIndex('by_couple', q => q.eq('coupleId', userCouple._id))
      .collect();

    for (const event of userEvents) {
      await ctx.db.patch(event._id, {
        coupleId: partnerCouple._id,
      });
    }

    // 3. Merge list items
    const userListItems = await ctx.db
      .query('listItems')
      .filter(q => q.eq(q.field('coupleId'), userCouple._id))
      .collect();

    for (const item of userListItems) {
      await ctx.db.patch(item._id, {
        coupleId: partnerCouple._id,
      });
    }

    // 5. Merge categories
    const userCategories = await ctx.db
      .query('categories')
      .withIndex('by_couple', q => q.eq('coupleId', userCouple._id))
      .collect();

    // Only merge non-default categories to avoid duplicates
    for (const category of userCategories) {
      if (!category.isDefault) {
        await ctx.db.patch(category._id, {
          coupleId: partnerCouple._id,
        });
      }
    }

    // 6. Delete default categories from user's old couple
    for (const category of userCategories) {
      if (category.isDefault) {
        await ctx.db.delete(category._id);
      }
    }

    // Delete the user's old solo couple account
    await ctx.db.delete(userCouple._id);

    return {
      newCoupleId: partnerCouple._id,
      refundAmount: gardenRefund,
      mergedSeeds: combinedSeeds,
      mergedBlooms: combinedBlooms,
    };
  },
});

/**
 * Clear a stone from the garden grid
 */
export const clearStone = mutation({
  args: {
    gridIndex: v.number(),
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

    const couple = await ctx.db.get(user.coupleId);
    if (!couple) {
      throw new Error('Couple not found');
    }

    // Validate grid index
    if (args.gridIndex < 0 || args.gridIndex >= 16) {
      throw new Error('Invalid grid index');
    }

    // Check if it's empty (stones are represented as null in initial grid)
    const cell = couple.gardenGrid[args.gridIndex];
    if (cell !== null) {
      throw new Error('Cell is not empty or contains a plant');
    }

    // Calculate stone cost based on remaining stones
    const stoneCosts = [4, 6, 8, 10, 12];
    const stoneIndex = 5 - couple.stonesRemaining;
    const cost = stoneCosts[stoneIndex] || 12;

    // Check if user has enough seeds
    if (couple.seeds < cost) {
      throw new Error('Not enough seeds');
    }

    // Clear the stone
    const newGrid = [...couple.gardenGrid];
    newGrid[args.gridIndex] = null;

    await ctx.db.patch(user.coupleId, {
      gardenGrid: newGrid,
      seeds: couple.seeds - cost,
      stonesRemaining: Math.max(0, couple.stonesRemaining - 1),
    });
  },
});

/**
 * Place a plant on the garden grid
 */
export const placePlant = mutation({
  args: {
    gridIndex: v.number(),
    plantId: v.id('plants'),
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

    const couple = await ctx.db.get(user.coupleId);
    if (!couple) {
      throw new Error('Couple not found');
    }

    // Validate grid index
    if (args.gridIndex < 0 || args.gridIndex >= 16) {
      throw new Error('Invalid grid index');
    }

    // Check current cell state
    const currentCell = couple.gardenGrid[args.gridIndex];

    // Check if user owns the plant
    const inventory = await ctx.db
      .query('inventory')
      .withIndex('by_couple_and_item', q =>
        q.eq('coupleId', user.coupleId!).eq('itemId', args.plantId)
      )
      .filter(q => q.eq(q.field('itemType'), 'plant'))
      .first();

    if (!inventory || inventory.quantity < 1) {
      throw new Error('You do not own this plant');
    }

    // Place the plant
    const newGrid = [...couple.gardenGrid];
    newGrid[args.gridIndex] = {
      plantId: args.plantId,
      level: 1,
      placedAt: Date.now(),
    };

    await ctx.db.patch(user.coupleId, {
      gardenGrid: newGrid,
    });

    // Decrease inventory count
    if (inventory.quantity === 1) {
      await ctx.db.delete(inventory._id);
    } else {
      await ctx.db.patch(inventory._id, {
        quantity: inventory.quantity - 1,
      });
    }
  },
});

/**
 * Remove a plant from the garden grid
 */
export const removePlant = mutation({
  args: {
    gridIndex: v.number(),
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

    const couple = await ctx.db.get(user.coupleId);
    if (!couple) {
      throw new Error('Couple not found');
    }

    // Validate grid index
    if (args.gridIndex < 0 || args.gridIndex >= 16) {
      throw new Error('Invalid grid index');
    }

    // Check if there's a plant
    const plant = couple.gardenGrid[args.gridIndex];
    if (!plant || typeof plant !== 'object' || !('plantId' in plant)) {
      throw new Error('No plant at this position');
    }

    // Remove the plant
    const newGrid = [...couple.gardenGrid];
    newGrid[args.gridIndex] = null;

    await ctx.db.patch(user.coupleId, {
      gardenGrid: newGrid,
    });

    // Return plant to inventory
    const existingInventory = await ctx.db
      .query('inventory')
      .withIndex('by_couple_and_item', q =>
        q.eq('coupleId', user.coupleId!).eq('itemId', plant.plantId)
      )
      .filter(q => q.eq(q.field('itemType'), 'plant'))
      .first();

    if (existingInventory) {
      await ctx.db.patch(existingInventory._id, {
        quantity: existingInventory.quantity + 1,
      });
    } else {
      await ctx.db.insert('inventory', {
        coupleId: user.coupleId,
        itemType: 'plant',
        itemId: plant.plantId,
        quantity: 1,
        acquiredAt: Date.now(),
      });
    }
  },
});

/**
 * Get partner's recent activities (completed events and goals)
 */
export const getPartnerRecentActivities = query({
  args: {},
  returns: v.array(
    v.object({
      id: v.string(),
      activity: v.string(),
      time: v.string(),
      type: v.union(v.literal('task'), v.literal('list'), v.literal('plant')),
    })
  ),
  handler: async ctx => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return [];
    }

    const user = await ctx.db.get(userId);
    if (!user || !user.coupleId) {
      return [];
    }

    const couple = await ctx.db.get(user.coupleId);
    if (!couple || !couple.partnerAId || !couple.partnerBId) {
      // No partner yet
      return [];
    }

    // Determine partner ID
    const partnerId = couple.partnerAId === userId ? couple.partnerBId : couple.partnerAId;
    const partnerRole = couple.partnerAId === userId ? 'partnerB' : 'partnerA';

    const partner = await ctx.db.get(partnerId);
    if (!partner) {
      return [];
    }

    const activities = [];
    const now = Date.now();
    const oneDayAgo = now - 24 * 60 * 60 * 1000;

    // Get recent event completions by partner
    const recentCompletions = await ctx.db
      .query('eventCompletions')
      .filter(q =>
        q.and(
          q.eq(q.field('coupleId'), couple._id),
          q.eq(q.field('completedBy'), partnerRole),
          q.gte(q.field('completedAt'), oneDayAgo)
        )
      )
      .order('desc')
      .take(10);

    // Get event details for each completion
    for (const completion of recentCompletions) {
      // Get the weekly event details
      if (completion.weeklyEventId) {
        const weeklyEvent = await ctx.db.get(completion.weeklyEventId);
        if (weeklyEvent) {
          const time = new Date(completion.completedAt).toLocaleTimeString('en-US', {
            hour: 'numeric',
            minute: '2-digit',
            hour12: true,
          });

          activities.push({
            id: completion._id,
            activity: `Completed "${weeklyEvent.title}"`,
            time,
            type: 'task' as const,
          });
        }
      }
    }

    // Get recently completed list items by partner
    const recentListItems = await ctx.db
      .query('listItems')
      .filter(q => 
        q.and(
          q.eq(q.field('coupleId'), couple._id),
          q.eq(q.field('status'), 'completed')
        )
      )
      .order('desc')
      .take(5);

    for (const item of recentListItems) {
      if (item.completedAt && item.completedAt > oneDayAgo) {
        const time = new Date(item.completedAt).toLocaleTimeString('en-US', {
          hour: 'numeric',
          minute: '2-digit',
          hour12: true,
        });

        activities.push({
          id: item._id,
          activity: `Completed ${item.type}: "${item.title}"`,
          time,
          type: 'list' as const,
        });
      }
    }

    // Sort all activities by time (most recent first)
    activities.sort((a, b) => {
      // Convert time strings back to dates for comparison
      const timeA = new Date(`1970/01/01 ${a.time}`).getTime();
      const timeB = new Date(`1970/01/01 ${b.time}`).getTime();
      return timeB - timeA;
    });

    // Return top 5 activities
    return activities.slice(0, 5);
  },
});
