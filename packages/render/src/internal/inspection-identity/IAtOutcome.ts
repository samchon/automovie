import type { IClearCollisionCheck } from "./IClearCollisionCheck";
import type { ICollisionCheckLimit } from "./ICollisionCheckLimit";
import type { IPlacedCollisionWitness } from "./IPlacedCollisionWitness";

/** The outcome of resolving one pair at its actual placed instant. */
export type IAtOutcome =
  | IClearCollisionCheck
  | ICollisionCheckLimit
  | IPlacedCollisionWitness;
