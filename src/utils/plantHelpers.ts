/**
 * Plant-related utility functions and constants
 */

import { PlantRarity } from '@/types/convex';

/**
 * Rarity color mapping for UI
 */
export const RARITY_COLORS = {
  common: '#8B7355',
  uncommon: '#6B9B37',
  rare: '#4A90E2',
  epic: '#9B59B6',
  legendary: '#E94B3C',
} as const;

/**
 * Rarity display names
 */
export const RARITY_NAMES = {
  common: 'Common',
  uncommon: 'Uncommon',
  rare: 'Rare',
  epic: 'Epic',
  legendary: 'Legendary',
} as const;

/**
 * Helper function to get rarity color
 */
export const getRarityColor = (rarity: PlantRarity): string => {
  return RARITY_COLORS[rarity];
};

/**
 * Helper function to get rarity display name
 */
export const getRarityName = (rarity: PlantRarity): string => {
  return RARITY_NAMES[rarity];
};

/**
 * Helper function to convert 2D grid coordinates to 1D array index
 */
export const gridCoordsToIndex = (row: number, col: number): number => {
  return row * 4 + col;
};

/**
 * Helper function to convert 1D array index to 2D grid coordinates
 */
export const indexToGridCoords = (index: number): { row: number; col: number } => {
  return {
    row: Math.floor(index / 4),
    col: index % 4,
  };
};

/**
 * Get base seed rate from plant rarity
 */
export const getBaseSeedRate = (rarity: PlantRarity): number => {
  switch (rarity) {
    case 'common':
      return 2;
    case 'uncommon':
      return 3;
    case 'rare':
      return 5;
    case 'epic':
      return 8;
    case 'legendary':
      return 12;
    default:
      return 2;
  }
};

/**
 * Calculate seeds per second based on plant and level
 */
export const calculateSeedsPerSecond = (rarity: PlantRarity, level: number): number => {
  const baseSeedRate = getBaseSeedRate(rarity);
  return baseSeedRate * (1 + (level - 1) * 0.5); // 50% increase per level
};

/**
 * Plant upgrade cost interface
 */
export interface PlantUpgradeCost {
  seeds: number;
  blooms: number;
}

/**
 * Calculate upgrade cost for next level
 */
export const calculateUpgradeCost = (
  rarity: PlantRarity,
  currentLevel: number
): PlantUpgradeCost => {
  const baseCosts = {
    common: { seeds: 10, blooms: 1 },
    uncommon: { seeds: 25, blooms: 2 },
    rare: { seeds: 50, blooms: 5 },
    epic: { seeds: 75, blooms: 8 },
    legendary: { seeds: 100, blooms: 10 },
  };

  const base = baseCosts[rarity];
  const multiplier = Math.pow(1.5, currentLevel - 1); // 50% increase per level

  return {
    seeds: Math.floor(base.seeds * multiplier),
    blooms: Math.floor(base.blooms * multiplier),
  };
};
