/**
 * Type utilities for Convex schema types
 * Following best practices from https://docs.convex.dev/database/schemas#typescript-types
 */

import { Doc } from '@convex/_generated/dataModel';

// Re-export commonly used Convex types
export type { Doc, Id } from '@convex/_generated/dataModel';

// Extract literal types from schema - Plant types
export type PlantRarity = Doc<'plants'>['rarity'];
export type PlantType = Doc<'plants'>['type'];

// Extract literal types from schema - Other types
export type EventOwners = Doc<'events'>['owners'];
export type EventStatus = Doc<'events'>['status'];
export type WeeklyEventStatus = Doc<'weeklyEvents'>['status'];
export type ListItemType = Doc<'listItems'>['type'];
export type ListItemStatus = Doc<'listItems'>['status'];
export type InventoryItemType = Doc<'inventory'>['itemType'];
export type VanityRarity = Doc<'vanityItems'>['rarity'];

// Garden grid types extracted from couples schema
export type PlantInstance = NonNullable<Doc<'couples'>['gardenGrid'][number]>;
export type GardenGrid = Doc<'couples'>['gardenGrid'];

// Type guards
export function isPlantInstance(cell: GardenGrid[number]): cell is PlantInstance {
  return cell !== null && 'plantId' in cell;
}
