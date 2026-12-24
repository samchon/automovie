import type { MotionInventory } from "@automovie/gallery/compute";

/**
 * The motions the landing page's rail shows, each tried alone and baked, in
 * the rail's order: a spread across sport, combat, dance, exercise, gesture
 * and gait, so the rail reads as the vocabulary's range.
 */
export const LANDING_RAIL: readonly MotionInventory.IActionEntry["name"][] = [
  "roll",
  "karatePunches",
  "rearUppercut",
  "frontSalto",
  "backSalto",
  "warriorTwo",
  "burpee",
  "dodge",
  "frontCrawl",
  "goalkeeperDiveLeft",
  "dance",
  "slidingTackle",
  "bow",
  "swagger",
  "fistPump",
];
