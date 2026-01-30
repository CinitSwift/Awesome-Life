export type AchievementType =
  | 'plants_discovered'
  | 'tasks_completed'
  | 'seeds_earned'
  | 'prestige_reached'
  | 'consecutive_days'
  | 'plants_placed'
  | 'gym_prs_achieved';

export interface AchievementTemplate {
  id: AchievementType;
  name: string;
  description: string;
  icon: string;
}

export const ACHIEVEMENT_TEMPLATES: Record<AchievementType, AchievementTemplate> = {
  plants_discovered: {
    id: 'plants_discovered',
    name: '植物发现者',
    description: '发现并收集不同种类的植物',
    icon: 'Flower2',
  },
  tasks_completed: {
    id: 'tasks_completed',
    name: '效率达人',
    description: '完成情侣共同的任务或活动',
    icon: 'CheckSquare',
  },
  seeds_earned: {
    id: 'seeds_earned',
    name: '播种希望',
    description: '累计赚取足够的种子',
    icon: 'Sprout',
  },
  prestige_reached: {
    id: 'prestige_reached',
    name: '声望显赫',
    description: '提升情侣声望等级',
    icon: 'Award',
  },
  consecutive_days: {
    id: 'consecutive_days',
    name: '持之以恒',
    description: '连续登录并打卡的天数',
    icon: 'Calendar',
  },
  plants_placed: {
    id: 'plants_placed',
    name: '园艺大师',
    description: '在花园中放置植物',
    icon: 'Palmtree',
  },
  gym_prs_achieved: {
    id: 'gym_prs_achieved',
    name: '健身先锋',
    description: '打破健身个人记录（PR）',
    icon: 'Dumbbell',
  },
};
