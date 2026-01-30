import { getAuthUserId } from '@convex-dev/auth/server';
import { mutation, query } from './_generated/server';
import { v } from 'convex/values';
import { Doc, Id } from './_generated/dataModel';

/**
 * Search for a user by their display name
 */
export const searchByDisplayName = query({
  args: { displayName: v.string() },
  returns: v.union(
    v.null(),
    v.object({
      userId: v.id('users'),
      coupleId: v.id('couples'),
      displayName: v.string(),
    })
  ),
  handler: async (ctx, args) => {
    const currentUserId = await getAuthUserId(ctx);
    if (!currentUserId) {
      return null;
    }

    // Find user by display name
    const user = await ctx.db
      .query('users')
      .withIndex('by_display_name', q => q.eq('displayName', args.displayName))
      .first();

    if (!user || !user.coupleId || user._id === currentUserId) {
      return null;
    }

    return {
      userId: user._id,
      coupleId: user.coupleId,
      displayName: user.displayName!,
    };
  },
});

/**
 * Send a friend request to another couple
 */
export const sendFriendRequest = mutation({
  args: { displayName: v.string() },
  returns: v.object({
    success: v.boolean(),
    message: v.string(),
  }),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return { success: false, message: 'Not authenticated' };
    }

    const currentUser = await ctx.db.get(userId);
    if (!currentUser || !currentUser.coupleId) {
      return { success: false, message: 'You need to create or join a couple first' };
    }

    // Find target user by display name
    const targetUser = await ctx.db
      .query('users')
      .withIndex('by_display_name', q => q.eq('displayName', args.displayName))
      .first();

    if (!targetUser || !targetUser.coupleId) {
      return { success: false, message: 'User not found or not in a couple' };
    }

    if (targetUser.coupleId === currentUser.coupleId) {
      return { success: false, message: 'Cannot add yourself as a friend' };
    }

    // Check if friendship already exists
    const existingFriendship = await ctx.db
      .query('friendships')
      .filter(q =>
        q.or(
          q.and(
            q.eq(q.field('coupleIdA'), currentUser.coupleId),
            q.eq(q.field('coupleIdB'), targetUser.coupleId)
          ),
          q.and(
            q.eq(q.field('coupleIdA'), targetUser.coupleId),
            q.eq(q.field('coupleIdB'), currentUser.coupleId)
          )
        )
      )
      .first();

    if (existingFriendship) {
      if (existingFriendship.status === 'accepted') {
        return { success: false, message: 'Already friends with this couple' };
      } else {
        return { success: false, message: 'Friend request already pending' };
      }
    }

    // Create friend request
    await ctx.db.insert('friendships', {
      coupleIdA: currentUser.coupleId,
      coupleIdB: targetUser.coupleId,
      status: 'pending',
      requestedBy: currentUser.coupleId,
      createdAt: Date.now(),
    });

    return { success: true, message: 'Friend request sent!' };
  },
});

/**
 * Accept a pending friend request
 */
export const acceptFriendRequest = mutation({
  args: { friendshipId: v.id('friendships') },
  returns: v.object({
    success: v.boolean(),
    message: v.string(),
  }),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return { success: false, message: 'Not authenticated' };
    }

    const currentUser = await ctx.db.get(userId);
    if (!currentUser || !currentUser.coupleId) {
      return { success: false, message: 'User not in a couple' };
    }

    const friendship = await ctx.db.get(args.friendshipId);
    if (!friendship) {
      return { success: false, message: 'Friend request not found' };
    }

    // Verify the current user's couple is the recipient of the request
    const isRecipient =
      (friendship.coupleIdA === currentUser.coupleId &&
        friendship.requestedBy === friendship.coupleIdB) ||
      (friendship.coupleIdB === currentUser.coupleId &&
        friendship.requestedBy === friendship.coupleIdA);

    if (!isRecipient) {
      return { success: false, message: 'You cannot accept this friend request' };
    }

    // Update friendship status
    await ctx.db.patch(args.friendshipId, {
      status: 'accepted',
    });

    return { success: true, message: 'Friend request accepted!' };
  },
});

/**
 * Reject or cancel a friend request
 */
export const rejectFriendRequest = mutation({
  args: { friendshipId: v.id('friendships') },
  returns: v.object({
    success: v.boolean(),
    message: v.string(),
  }),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return { success: false, message: 'Not authenticated' };
    }

    const currentUser = await ctx.db.get(userId);
    if (!currentUser || !currentUser.coupleId) {
      return { success: false, message: 'User not in a couple' };
    }

    const friendship = await ctx.db.get(args.friendshipId);
    if (!friendship) {
      return { success: false, message: 'Friend request not found' };
    }

    // Verify the current user's couple is involved in this friendship
    if (
      friendship.coupleIdA !== currentUser.coupleId &&
      friendship.coupleIdB !== currentUser.coupleId
    ) {
      return { success: false, message: 'You are not involved in this friend request' };
    }

    // Delete the friendship
    await ctx.db.delete(args.friendshipId);

    return { success: true, message: 'Friend request cancelled' };
  },
});

/**
 * Remove an existing friend
 */
export const removeFriend = mutation({
  args: { friendshipId: v.id('friendships') },
  returns: v.object({
    success: v.boolean(),
    message: v.string(),
  }),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return { success: false, message: 'Not authenticated' };
    }

    const currentUser = await ctx.db.get(userId);
    if (!currentUser || !currentUser.coupleId) {
      return { success: false, message: 'User not in a couple' };
    }

    const friendship = await ctx.db.get(args.friendshipId);
    if (!friendship || friendship.status !== 'accepted') {
      return { success: false, message: 'Friend not found' };
    }

    // Verify the current user's couple is involved in this friendship
    if (
      friendship.coupleIdA !== currentUser.coupleId &&
      friendship.coupleIdB !== currentUser.coupleId
    ) {
      return { success: false, message: 'You are not friends with this couple' };
    }

    // Delete the friendship
    await ctx.db.delete(args.friendshipId);

    return { success: true, message: 'Friend removed' };
  },
});

/**
 * Get list of accepted friends
 */
export const getFriends = query({
  args: {},
  returns: v.array(
    v.object({
      friendshipId: v.id('friendships'),
      coupleId: v.id('couples'),
      displayNames: v.array(v.string()),
      gardenPreview: v.object({
        plantCount: v.number(),
        prestigeLevel: v.number(),
        seeds: v.number(),
        blooms: v.number(),
      }),
    })
  ),
  handler: async ctx => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return [];
    }

    const currentUser = await ctx.db.get(userId);
    if (!currentUser || !currentUser.coupleId) {
      return [];
    }

    // Get all accepted friendships
    const friendships = await ctx.db
      .query('friendships')
      .filter(q =>
        q.and(
          q.eq(q.field('status'), 'accepted'),
          q.or(
            q.eq(q.field('coupleIdA'), currentUser.coupleId),
            q.eq(q.field('coupleIdB'), currentUser.coupleId)
          )
        )
      )
      .collect();

    // Map friendships to friend data
    const friends = await Promise.all(
      friendships.map(async friendship => {
        const friendCoupleId =
          friendship.coupleIdA === currentUser.coupleId
            ? friendship.coupleIdB
            : friendship.coupleIdA;

        const friendCouple = await ctx.db.get(friendCoupleId);
        if (!friendCouple) return null;

        // Get partner display names
        const partnerA = friendCouple.partnerAId ? await ctx.db.get(friendCouple.partnerAId) : null;
        const partnerB = friendCouple.partnerBId ? await ctx.db.get(friendCouple.partnerBId) : null;

        const displayNames: string[] = [];
        if (partnerA?.displayName) displayNames.push(partnerA.displayName);
        if (partnerB?.displayName) displayNames.push(partnerB.displayName);

        // Count plants in garden
        const plantCount = friendCouple.gardenGrid.filter(slot => slot !== null).length;

        return {
          friendshipId: friendship._id,
          coupleId: friendCoupleId,
          displayNames,
          gardenPreview: {
            plantCount,
            prestigeLevel: friendCouple.prestigeLevel,
            seeds: friendCouple.seeds,
            blooms: friendCouple.blooms,
          },
        };
      })
    );

    return friends.filter(friend => friend !== null) as any;
  },
});

/**
 * Get pending friend requests
 */
export const getPendingRequests = query({
  args: {},
  returns: v.array(
    v.object({
      friendshipId: v.id('friendships'),
      coupleId: v.id('couples'),
      displayNames: v.array(v.string()),
      isIncoming: v.boolean(),
    })
  ),
  handler: async ctx => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return [];
    }

    const currentUser = await ctx.db.get(userId);
    if (!currentUser || !currentUser.coupleId) {
      return [];
    }

    // Get all pending friendships
    const friendships = await ctx.db
      .query('friendships')
      .filter(q =>
        q.and(
          q.eq(q.field('status'), 'pending'),
          q.or(
            q.eq(q.field('coupleIdA'), currentUser.coupleId),
            q.eq(q.field('coupleIdB'), currentUser.coupleId)
          )
        )
      )
      .collect();

    // Map friendships to request data
    const requests = await Promise.all(
      friendships.map(async friendship => {
        const otherCoupleId =
          friendship.coupleIdA === currentUser.coupleId
            ? friendship.coupleIdB
            : friendship.coupleIdA;

        const otherCouple = await ctx.db.get(otherCoupleId);
        if (!otherCouple) return null;

        // Get partner display names
        const partnerA = otherCouple.partnerAId ? await ctx.db.get(otherCouple.partnerAId) : null;
        const partnerB = otherCouple.partnerBId ? await ctx.db.get(otherCouple.partnerBId) : null;

        const displayNames: string[] = [];
        if (partnerA?.displayName) displayNames.push(partnerA.displayName);
        if (partnerB?.displayName) displayNames.push(partnerB.displayName);

        const isIncoming = friendship.requestedBy !== currentUser.coupleId;

        return {
          friendshipId: friendship._id,
          coupleId: otherCoupleId,
          displayNames,
          isIncoming,
        };
      })
    );

    return requests.filter(request => request !== null) as any;
  },
});

/**
 * Get a friend's garden data for viewing
 */
export const getFriendGarden = query({
  args: { coupleId: v.id('couples') },
  returns: v.union(
    v.null(),
    v.object({
      couple: v.object({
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
        prestigeLevel: v.number(),
        prestigeBonus: v.number(),
      }),
      displayNames: v.array(v.string()),
    })
  ),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return null;
    }

    const currentUser = await ctx.db.get(userId);
    if (!currentUser || !currentUser.coupleId) {
      return null;
    }

    // Check if they are friends
    const friendship = await ctx.db
      .query('friendships')
      .filter(q =>
        q.and(
          q.eq(q.field('status'), 'accepted'),
          q.or(
            q.and(
              q.eq(q.field('coupleIdA'), currentUser.coupleId),
              q.eq(q.field('coupleIdB'), args.coupleId)
            ),
            q.and(
              q.eq(q.field('coupleIdA'), args.coupleId),
              q.eq(q.field('coupleIdB'), currentUser.coupleId)
            )
          )
        )
      )
      .first();

    if (!friendship) {
      return null;
    }

    const couple = await ctx.db.get(args.coupleId);
    if (!couple) {
      return null;
    }

    // Get partner display names
    const partnerA = couple.partnerAId ? await ctx.db.get(couple.partnerAId) : null;
    const partnerB = couple.partnerBId ? await ctx.db.get(couple.partnerBId) : null;

    const displayNames: string[] = [];
    if (partnerA?.displayName) displayNames.push(partnerA.displayName);
    if (partnerB?.displayName) displayNames.push(partnerB.displayName);

    // Populate garden grid with plant details
    const populatedGardenGrid = await Promise.all(
      couple.gardenGrid.map(async slot => {
        if (!slot) return null;

        const plant = await ctx.db.get(slot.plantId);
        if (!plant) return null;

        return {
          ...slot,
          plant: {
            _id: plant._id,
            _creationTime: plant._creationTime,
            name: plant.name,
            type: plant.type,
            rarity: plant.rarity,
            spriteFile: plant.spriteFile,
            description: plant.description,
          },
        };
      })
    );

    return {
      couple: {
        seeds: couple.seeds,
        blooms: couple.blooms,
        gardenGrid: populatedGardenGrid,
        prestigeLevel: couple.prestigeLevel,
        prestigeBonus: couple.prestigeBonus,
      },
      displayNames,
    };
  },
});
