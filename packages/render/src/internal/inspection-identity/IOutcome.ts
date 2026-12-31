import type { IClearCollisionCheck } from "./IClearCollisionCheck";
import type { ICollisionCheckLimit } from "./ICollisionCheckLimit";
import type { ICollisionCheckWitness } from "./ICollisionCheckWitness";
import type { IExcludedCollisionCheck } from "./IExcludedCollisionCheck";

/**
 * What a search tells of one pair in its span.
 */
export type IOutcome =
  | IClearCollisionCheck
  | ICollisionCheckLimit
  | ICollisionCheckWitness
  | IExcludedCollisionCheck;
