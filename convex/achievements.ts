import { getAuthUserId } from '@convex-dev/auth/server';
import { mutation, query } from './_generated/server';
import { v } from 'convex/values';

/**
 * Initialize default achievements for a new couple
 */
export const initializeAchievements = mutation({
  args: {
    coupleId: v.id('couples'),
  },
  returns: v.array(v.id('achievements')),
  handler: async (ctx, args) => {
    const achievementIds: any[] = [];

    // Define default achievements
    const defaultAchievements = [
      // Plant Discovery Achievements
      {
        achievementType: 'plants_discovered' as const,
        currentProgress: 0,
        targetValue: 5,
        rewardType: 'unlock_plants' as const,
        rewardData: { message: 'Unlock rare plants in shop' },
      },
      {
        achievementType: 'plants_discovered' as const,
        currentProgress: 0,
        targetValue: 15,
        rewardType: 'unlock_plants' as const,
        rewardData: { message: 'Unlock epic plants in shop' },
      },
      {
        achievementType: 'plants_discovered' as const,
        currentProgress: 0,
        targetValue: 30,
        rewardType: 'unlock_plants' as const,
        rewardData: { message: 'Unlock legendary plants in shop' },
      },

      // Task Completion Achievements
      {
        achievementType: 'tasks_completed' as const,
        currentProgress: 0,
        targetValue: 50,
        rewardType: 'unlock_decorations' as const,
        rewardData: { message: 'Unlock garden decorations' },
      },
      {
        achievementType: 'tasks_completed' as const,
        currentProgress: 0,
        targetValue: 200,
        rewardType: 'unlock_avatar_items' as const,
        rewardData: { message: 'Unlock exclusive avatar items' },
      },
      {
        achievementType: 'tasks_completed' as const,
        currentProgress: 0,
        targetValue: 1000,
        rewardType: 'shop_discount' as const,
        rewardData: { discountPercent: 15, message: '15% shop discount' },
      },

      // Prestige Achievements
      {
        achievementType: 'prestige_reached' as const,
        currentProgress: 0,
        targetValue: 3,
        rewardType: 'unlock_plants' as const,
        rewardData: { message: 'Unlock season-exclusive plants' },
      },
      {
        achievementType: 'prestige_reached' as const,
        currentProgress: 0,
        targetValue: 10,
        rewardType: 'bonus_loot_chance' as const,
        rewardData: { bonusPercent: 25, message: '+25% rare loot chance' },
      },

      // Daily Engagement
      {
        achievementType: 'consecutive_days' as const,
        currentProgress: 0,
        targetValue: 7,
        rewardType: 'unlock_avatar_items' as const,
        rewardData: { message: 'Weekly warrior avatar items' },
      },
      {
        achievementType: 'consecutive_days' as const,
        currentProgress: 0,
        targetValue: 30,
        rewardType: 'unlock_avatar_items' as const,
        rewardData: { message: 'Monthly master avatar items' },
      },
    ];

    // Insert all achievements
    for (const achievement of defaultAchievements) {
      const achievementId = await ctx.db.insert('achievements', {
        coupleId: args.coupleId,
        ...achievement,
        isCompleted: false,
        createdAt: Date.now(),
      });
      achievementIds.push(achievementId);
    }

    return achievementIds;
  },
});

/**
 * Get all achievements for the current user's couple
 */
export const getAchievements = query({
  args: {},
  returns: v.array(
    v.object({
      _id: v.id('achievements'),
      achievementType: v.union(
        v.literal('plants_discovered'),
        v.literal('tasks_completed'),
        v.literal('seeds_earned'),
        v.literal('prestige_reached'),
        v.literal('consecutive_days'),
        v.literal('plants_placed'),
        v.literal('gym_prs_achieved')
      ),
      currentProgress: v.number(),
      targetValue: v.number(),
      isCompleted: v.boolean(),
      completedAt: v.optional(v.number()),
      rewardType: v.union(
        v.literal('unlock_plants'),
        v.literal('unlock_decorations'),
        v.literal('unlock_avatar_items'),
        v.literal('shop_discount'),
        v.literal('bonus_loot_chance')
      ),
      rewardData: v.optional(v.any()),
      progressPercent: v.number(),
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

    const achievements = await ctx.db
      .query('achievements')
      .withIndex('by_couple', q => q.eq('coupleId', user.coupleId!))
      .collect();

    // Add progress percentage for UI
    return achievements.map(achievement => ({
      ...achievement,
      progressPercent: Math.min(100, (achievement.currentProgress / achievement.targetValue) * 100),
    }));
  },
});

/**
 * Get completed achievements for the current user's couple
 */
export const getCompletedAchievements = query({
  args: {},
  returns: v.array(
    v.object({
      _id: v.id('achievements'),
      achievementType: v.union(
        v.literal('plants_discovered'),
        v.literal('tasks_completed'),
        v.literal('seeds_earned'),
        v.literal('prestige_reached'),
        v.literal('consecutive_days'),
        v.literal('plants_placed'),
        v.literal('gym_prs_achieved')
      ),
      targetValue: v.number(),
      completedAt: v.number(),
      rewardType: v.union(
        v.literal('unlock_plants'),
        v.literal('unlock_decorations'),
        v.literal('unlock_avatar_items'),
        v.literal('shop_discount'),
        v.literal('bonus_loot_chance')
      ),
      rewardData: v.optional(v.any()),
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

    const achievements = await ctx.db
      .query('achievements')
      .withIndex('by_couple_and_completed', q =>
        q.eq('coupleId', user.coupleId!).eq('isCompleted', true)
      )
      .collect();

    return achievements.map(achievement => ({
      _id: achievement._id,
      achievementType: achievement.achievementType,
      targetValue: achievement.targetValue,
      completedAt: achievement.completedAt!,
      rewardType: achievement.rewardType,
      rewardData: achievement.rewardData,
    }));
  },
});

export const getAchievementsByCouple = query({
  args: {
    coupleId: v.id('couples'),
  },
  returns: v.array(
    v.object({
      _id: v.id('achievements'),
      achievementType: v.union(
        v.literal('plants_discovered'),
        v.literal('tasks_completed'),
        v.literal('seeds_earned'),
        v.literal('prestige_reached'),
        v.literal('consecutive_days'),
        v.literal('plants_placed'),
        v.literal('gym_prs_achieved')
      ),
      currentProgress: v.number(),
      targetValue: v.number(),
      isCompleted: v.boolean(),
      rewardType: v.union(
        v.literal('unlock_plants'),
        v.literal('unlock_decorations'),
        v.literal('unlock_avatar_items'),
        v.literal('shop_discount'),
        v.literal('bonus_loot_chance')
      ),
      rewardData: v.optional(v.any()),
      completedAt: v.optional(v.number()),
      createdAt: v.number(),
      coupleId: v.id('couples'),
    })
  ),
  handler: async (ctx, args) => {
    const achievements = await ctx.db
      .query('achievements')
      .withIndex('by_couple', q => q.eq('coupleId', args.coupleId))
      .collect();

    return achievements.sort((a, b) => a.achievementType.localeCompare(b.achievementType));
  },
});

export const updateAchievementProgress = mutation({
  args: {
    achievementType: v.union(
      v.literal('plants_discovered'),
      v.literal('tasks_completed'),
      v.literal('seeds_earned'),
      v.literal('prestige_reached'),
      v.literal('consecutive_days'),
      v.literal('plants_placed'),
      v.literal('gym_prs_achieved')
    ),
    increment: v.optional(v.number()), // Default 1
    setValue: v.optional(v.number()), // Set to specific value instead of incrementing
  },
  returns: v.array(
    v.object({
      achievementId: v.id('achievements'),
      wasCompleted: v.boolean(),
      rewardType: v.union(
        v.literal('unlock_plants'),
        v.literal('unlock_decorations'),
        v.literal('unlock_avatar_items'),
        v.literal('shop_discount'),
        v.literal('bonus_loot_chance')
      ),
      rewardData: v.optional(v.any()),
    })
  ),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error('Not authenticated');
    }

    const user = await ctx.db.get(userId);
    if (!user || !user.coupleId) {
      throw new Error('User does not have a couple account');
    }

    // Get all incomplete achievements of this type
    const achievements = await ctx.db
      .query('achievements')
      .withIndex('by_couple_and_type', q =>
        q.eq('coupleId', user.coupleId!).eq('achievementType', args.achievementType)
      )
      .filter(q => q.eq(q.field('isCompleted'), false))
      .collect();

    const completedAchievements = [];

    for (const achievement of achievements) {
      let newProgress: number;

      if (args.setValue !== undefined) {
        newProgress = args.setValue;
      } else {
        const increment = args.increment ?? 1;
        newProgress = achievement.currentProgress + increment;
      }

      // Check if achievement is now completed
      const isNowCompleted = newProgress >= achievement.targetValue;

      const updateData: any = {
        currentProgress: newProgress,
      };

      if (isNowCompleted && !achievement.isCompleted) {
        updateData.isCompleted = true;
        updateData.completedAt = Date.now();
      }

      await ctx.db.patch(achievement._id, updateData);

      if (isNowCompleted && !achievement.isCompleted) {
        completedAchievements.push({
          achievementId: achievement._id,
          wasCompleted: true,
          rewardType: achievement.rewardType,
          rewardData: achievement.rewardData,
        });
      }
    }

    return completedAchievements;
  },
});

/**
 * Helper function to update multiple achievement types at once
 */
export const updateMultipleAchievements = mutation({
  args: {
    updates: v.array(
      v.object({
        achievementType: v.union(
          v.literal('plants_discovered'),
          v.literal('tasks_completed'),
          v.literal('seeds_earned'),
          v.literal('prestige_reached'),
          v.literal('consecutive_days'),
          v.literal('plants_placed'),
          v.literal('gym_prs_achieved')
        ),
        increment: v.optional(v.number()),
        setValue: v.optional(v.number()),
      })
    ),
  },
  returns: v.array(
    v.object({
      achievementId: v.id('achievements'),
      wasCompleted: v.boolean(),
      rewardType: v.union(
        v.literal('unlock_plants'),
        v.literal('unlock_decorations'),
        v.literal('unlock_avatar_items'),
        v.literal('shop_discount'),
        v.literal('bonus_loot_chance')
      ),
      rewardData: v.optional(v.any()),
    })
  ),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error('Not authenticated');
    }

    const user = await ctx.db.get(userId);
    if (!user || !user.coupleId) {
      throw new Error('User does not have a couple account');
    }

    const allCompletedAchievements = [];

    // Process each update by directly implementing the logic here
    for (const update of args.updates) {
      // Get all incomplete achievements of this type
      const achievements = await ctx.db
        .query('achievements')
        .withIndex('by_couple_and_type', q =>
          q.eq('coupleId', user.coupleId!).eq('achievementType', update.achievementType)
        )
        .filter(q => q.eq(q.field('isCompleted'), false))
        .collect();

      for (const achievement of achievements) {
        let newProgress: number;

        if (update.setValue !== undefined) {
          newProgress = update.setValue;
        } else {
          const increment = update.increment ?? 1;
          newProgress = achievement.currentProgress + increment;
        }

        // Check if achievement is now completed
        const isNowCompleted = newProgress >= achievement.targetValue;

        const updateData: any = {
          currentProgress: newProgress,
        };

        if (isNowCompleted && !achievement.isCompleted) {
          updateData.isCompleted = true;
          updateData.completedAt = Date.now();
        }

        await ctx.db.patch(achievement._id, updateData);

        if (isNowCompleted && !achievement.isCompleted) {
          allCompletedAchievements.push({
            achievementId: achievement._id,
            wasCompleted: true,
            rewardType: achievement.rewardType,
            rewardData: achievement.rewardData,
          });
        }
      }
    }

    return allCompletedAchievements;
  },
});
