/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as achievements from "../achievements.js";
import type * as auth from "../auth.js";
import type * as categories from "../categories.js";
import type * as couples from "../couples.js";
import type * as events from "../events.js";
import type * as friends from "../friends.js";
import type * as gym from "../gym.js";
import type * as http from "../http.js";
import type * as inventory from "../inventory.js";
import type * as lists from "../lists.js";
import type * as lootboxes from "../lootboxes.js";
import type * as migrations_migrateToCategories from "../migrations/migrateToCategories.js";
import type * as plants from "../plants.js";
import type * as shop from "../shop.js";
import type * as users from "../users.js";
import type * as weeklyEvents from "../weeklyEvents.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  achievements: typeof achievements;
  auth: typeof auth;
  categories: typeof categories;
  couples: typeof couples;
  events: typeof events;
  friends: typeof friends;
  gym: typeof gym;
  http: typeof http;
  inventory: typeof inventory;
  lists: typeof lists;
  lootboxes: typeof lootboxes;
  "migrations/migrateToCategories": typeof migrations_migrateToCategories;
  plants: typeof plants;
  shop: typeof shop;
  users: typeof users;
  weeklyEvents: typeof weeklyEvents;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
