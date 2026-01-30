import { getAuthUserId } from '@convex-dev/auth/server';
import { mutation, query } from './_generated/server';
import { v } from 'convex/values';

/**
 * Create or update user profile after authentication.
 * This should be called after Google sign-in to set up the user's display name and avatar.
 */
export const createOrUpdateProfile = mutation({
  args: {
    displayName: v.string(),
    avatarLayers: v.optional(
      v.object({
        skinTone: v.number(),
        hair: v.number(),
        outfit: v.number(),
        hat: v.number(),
      })
    ),
  },
  returns: v.id('users'),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error('Not authenticated');
    }

    // The user document already exists from Convex Auth
    // We just need to update it with our custom fields
    const user = await ctx.db.get(userId);
    if (!user) {
      throw new Error('User not found');
    }

    // Update user with profile information
    await ctx.db.patch(userId, {
      displayName: args.displayName,
      avatarLayers: args.avatarLayers || {
        skinTone: 0,
        hair: 0,
        outfit: 0,
        hat: 0,
      },
      createdAt: user.createdAt || Date.now(),
    });

    // Create a couple if the user doesn't have one yet (all users start as solo)
    if (!user.coupleId) {
      // Create initial 4x4 garden grid (16 slots, all empty initially)
      const gardenGrid = Array(16).fill(null);

      // Create couple with starter pack
      const coupleId = await ctx.db.insert('couples', {
        partnerAId: userId,
        partnerBId: undefined, // Solo user initially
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

      // Add starter pack: 1 Common Plant Voucher (we'll give them a random common plant)
      const allPlants = await ctx.db.query('plants').collect();
      const commonPlants = allPlants.filter(plant => plant.rarity === 'common');

      if (commonPlants.length > 0) {
        // Give them a random common plant
        const randomCommonPlant = commonPlants[Math.floor(Math.random() * commonPlants.length)];

        // Add to inventory
        await ctx.db.insert('inventory', {
          coupleId,
          itemType: 'plant',
          itemId: randomCommonPlant._id,
          quantity: 1,
          acquiredAt: Date.now(),
        });

        // Add to discovered plants
        await ctx.db.patch(coupleId, {
          discoveredPlants: [randomCommonPlant._id],
        });
      }

      // Update user to reference the couple
      await ctx.db.patch(userId, {
        coupleId,
      });
    }

    return userId;
  },
});

/**
 * Get current user or throw if not found
 * @returns {Promise<User>} The current user
 * @throws {Error} If user is not authenticated
 */
export async function getCurrentUserOrThrow(ctx: any) {
  const userId = await getAuthUserId(ctx);
  if (!userId) {
    throw new Error('Not authenticated');
  }

  const user = await ctx.db.get(userId);
  if (!user) {
    throw new Error('User not found');
  }

  return user;
}

/**
 * Get current user profile
 */
export const getCurrentUser = query({
  args: {},
  returns: v.union(
    v.null(),
    v.object({
      _id: v.id('users'),
      _creationTime: v.number(),
      email: v.optional(v.string()),
      displayName: v.optional(v.string()),
      avatarLayers: v.optional(
        v.object({
          skinTone: v.number(),
          hair: v.number(),
          outfit: v.number(),
          hat: v.number(),
        })
      ),
      coupleId: v.optional(v.id('couples')),
      createdAt: v.optional(v.number()),
    })
  ),
  handler: async ctx => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return null;
    }

    const user = await ctx.db.get(userId);
    if (!user) {
      return null;
    }

    // Return only the fields we want to expose
    return {
      _id: user._id,
      _creationTime: user._creationTime,
      email: user.email,
      displayName: user.displayName,
      avatarLayers: user.avatarLayers,
      coupleId: user.coupleId,
      createdAt: user.createdAt,
    };
  },
});

/**
 * Update user avatar layers
 */
export const updateAvatar = mutation({
  args: {
    avatarLayers: v.object({
      skinTone: v.number(),
      hair: v.number(),
      outfit: v.number(),
      hat: v.number(),
    }),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error('Not authenticated');
    }

    await ctx.db.patch(userId, {
      avatarLayers: args.avatarLayers,
    });

    return null;
  },
});

/**
 * Check if current user has completed profile setup
 */
export const hasCompletedProfile = query({
  args: {},
  returns: v.boolean(),
  handler: async ctx => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return false;
    }

    const user = await ctx.db.get(userId);
    if (!user) {
      return false;
    }

    // Check if user has display name and avatar set up
    return !!(user.displayName && user.avatarLayers);
  },
});
