import type { IPlacedCollisionWitness } from "./IPlacedCollisionWitness";
import type { IClearCollisionCheck } from "./IClearCollisionCheck";
import type { ICollisionCheckLimit } from "./ICollisionCheckLimit";

/** The outcome of resolving one pair at its actual placed instant. */
export type IAtOutcome =
  | IClearCollisionCheck
  | ICollisionCheckLimit
  | IPlacedCollisionWitness;
