import { authTables } from '@convex-dev/auth/server';
import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';

const schema = defineSchema({
  ...authTables,

  // Extend users table with custom fields (following Convex Auth docs)
  users: defineTable({
    // Standard auth fields from authTables
    name: v.optional(v.string()),
    image: v.optional(v.string()),
    email: v.optional(v.string()),
    emailVerificationTime: v.optional(v.number()),
    phone: v.optional(v.string()),
    phoneVerificationTime: v.optional(v.number()),
    isAnonymous: v.optional(v.boolean()),

    // Custom fields for our app
    displayName: v.optional(v.string()),
    avatarLayers: v.optional(
      v.object({
        skinTone: v.number(), // 0-7 (8 options)
        hair: v.number(), // 0-9 (10 options)
        outfit: v.number(), // 0-4 (5 options)
        hat: v.number(), // 0-2 (3 options)
      })
    ),
    coupleId: v.optional(v.id('couples')),
    createdAt: v.optional(v.number()),
  })
    .index('email', ['email'])
    .index('by_display_name', ['displayName']),

  // Couple accounts (shared resources)
  couples: defineTable({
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
    ), // 16 slots for 4x4 grid
    stonesRemaining: v.number(),
    lastPassiveUpdate: v.number(),
    joinCode: v.optional(v.string()),
    joinCodeExpiry: v.optional(v.number()),
    createdAt: v.number(),
    // Prestige system fields
    prestigeLevel: v.number(), // Season number (0 = no prestige yet)
    prestigeBonus: v.number(), // Cumulative % bonus to passive generation
    discoveredPlants: v.array(v.id('plants')), // Collection of all discovered plant types
  }).index('by_join_code', ['joinCode']),

  // Event categories (user-defined)
  categories: defineTable({
    coupleId: v.id('couples'),
    name: v.string(),
    color: v.string(), // hex color code
    isDefault: v.boolean(), // whether this is a default category
    createdAt: v.number(),
  })
    .index('by_couple', ['coupleId'])
    .index('by_couple_and_name', ['coupleId', 'name']),

  // Weekly recurring event patterns
  weeklyEvents: defineTable({
    coupleId: v.id('couples'),
    title: v.string(),
    notes: v.optional(v.string()),
    categoryId: v.id('categories'), // Changed from hardcoded union to reference
    owners: v.union(v.literal('partnerA'), v.literal('partnerB'), v.literal('both')),
    startTime: v.string(), // "14:00" format for time only
    duration: v.number(), // in minutes
    daysOfWeek: v.array(v.number()), // [1, 5] for Mon, Fri (1=Mon, 7=Sun)
    status: v.union(v.literal('active'), v.literal('paused')),
    createdAt: v.number(),
  })
    .index('by_couple', ['coupleId'])
    .index('by_couple_and_status', ['coupleId', 'status']),

  // One-off events (specific dates)
  events: defineTable({
    coupleId: v.id('couples'),
    title: v.string(),
    notes: v.optional(v.string()),
    categoryId: v.id('categories'), // Changed from hardcoded union to reference
    owners: v.union(v.literal('partnerA'), v.literal('partnerB'), v.literal('both')),
    startDateTime: v.number(),
    duration: v.number(), // in minutes
    weeklyEventId: v.optional(v.id('weeklyEvents')), // For exceptions/overrides
    status: v.union(v.literal('pending'), v.literal('completed'), v.literal('cancelled')),
    completedAt: v.optional(v.number()),
    createdAt: v.number(),
  })
    .index('by_couple', ['coupleId'])
    .index('by_couple_and_date', ['coupleId', 'startDateTime'])
    .index('by_weekly_event', ['weeklyEventId']),

  // Daily completions of weekly event patterns
  eventCompletions: defineTable({
    coupleId: v.id('couples'),
    weeklyEventId: v.id('weeklyEvents'),
    completedDate: v.string(), // YYYY-MM-DD format for date tracking
    completedBy: v.union(v.literal('partnerA'), v.literal('partnerB')),
    completedAt: v.number(),
  })
    .index('by_couple_and_date', ['coupleId', 'completedDate'])
    .index('by_weekly_event_and_date', ['weeklyEventId', 'completedDate'])
    .index('by_couple_weekly_date', ['coupleId', 'weeklyEventId', 'completedDate']),

  // List items (movies, restaurants)
  listItems: defineTable({
    coupleId: v.id('couples'),
    type: v.union(v.literal('movie'), v.literal('restaurant')),
    title: v.string(),
    notes: v.optional(v.string()),
    status: v.union(v.literal('active'), v.literal('completed')),
    rating: v.optional(v.number()), // 1-5 star rating when completed
    completedAt: v.optional(v.number()),
    createdAt: v.number(),
  })
    .index('by_couple_and_type', ['coupleId', 'type'])
    .index('by_couple_type_status', ['coupleId', 'type', 'status']),

  // Gym entries
  gymEntries: defineTable({
    userId: v.id('users'),
    exercise: v.string(),
    weight: v.number(),
    reps: v.number(),
    date: v.number(),
    notes: v.optional(v.string()),
    isPR: v.boolean(),
    createdAt: v.number(),
  })
    .index('by_user', ['userId'])
    .index('by_user_and_date', ['userId', 'date'])
    .index('by_user_and_exercise', ['userId', 'exercise']),

  // Plant definitions
  plants: defineTable({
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
  }).index('by_rarity', ['rarity']),

  // User/couple inventory
  inventory: defineTable({
    coupleId: v.id('couples'),
    itemType: v.union(v.literal('plant'), v.literal('vanity')),
    itemId: v.union(v.id('plants'), v.id('vanityItems')),
    quantity: v.number(),
    acquiredAt: v.number(),
  })
    .index('by_couple', ['coupleId'])
    .index('by_couple_and_type', ['coupleId', 'itemType'])
    .index('by_couple_and_item', ['coupleId', 'itemId']),

  // Vanity items (cosmetics)
  vanityItems: defineTable({
    name: v.string(),
    rarity: v.union(
      v.literal('common'),
      v.literal('uncommon'),
      v.literal('rare'),
      v.literal('legendary')
    ),
    layer: v.union(
      v.literal('hair'),
      v.literal('hat'),
      v.literal('outfit'),
      v.literal('accessory')
    ),
    spriteFile: v.string(),
    description: v.optional(v.string()),
  })
    .index('by_layer', ['layer'])
    .index('by_rarity', ['rarity']),

  // Daily shop items
  shopItems: defineTable({
    date: v.string(), // YYYY-MM-DD format
    items: v.array(
      v.object({
        itemType: v.union(v.literal('plant'), v.literal('vanity')),
        itemId: v.union(v.id('plants'), v.id('vanityItems')),
        price: v.number(),
        currency: v.union(v.literal('seeds'), v.literal('blooms')),
      })
    ),
    createdAt: v.number(),
  }).index('by_date', ['date']),

  // Achievement tracking
  achievements: defineTable({
    coupleId: v.id('couples'),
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
    rewardData: v.optional(v.any()), // Specific unlock details (plant IDs, discount %, etc.)
    createdAt: v.number(),
  })
    .index('by_couple', ['coupleId'])
    .index('by_couple_and_type', ['coupleId', 'achievementType'])
    .index('by_couple_and_completed', ['coupleId', 'isCompleted']),

  // Lootbox definitions
  lootboxes: defineTable({
    name: v.string(),
    description: v.string(),
    cost: v.number(),
    currency: v.union(v.literal('seeds'), v.literal('blooms')),
    isActive: v.boolean(),
    createdAt: v.number(),
  }).index('by_active', ['isActive']),

  // Individual lootbox reward entries with drop chances
  lootboxRewards: defineTable({
    lootboxId: v.id('lootboxes'),
    itemType: v.union(v.literal('plant'), v.literal('vanity')),
    itemId: v.union(v.id('plants'), v.id('vanityItems')),
    dropChance: v.number(), // Percentage as integer (e.g., 70 for 70%)
    createdAt: v.number(),
  })
    .index('by_lootbox', ['lootboxId'])
    .index('by_lootbox_and_type', ['lootboxId', 'itemType']),

  // Friend relationships between couples
  friendships: defineTable({
    coupleIdA: v.id('couples'),
    coupleIdB: v.id('couples'),
    status: v.union(v.literal('pending'), v.literal('accepted')),
    requestedBy: v.id('couples'),
    createdAt: v.number(),
  })
    .index('by_couple_a', ['coupleIdA'])
    .index('by_couple_b', ['coupleIdB'])
    .index('by_status', ['status']),
});

export default schema;
