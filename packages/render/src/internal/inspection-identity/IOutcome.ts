import type { ICollisionCheckWitness } from "./ICollisionCheckWitness";
import type { IClearCollisionCheck } from "./IClearCollisionCheck";
import type { ICollisionCheckLimit } from "./ICollisionCheckLimit";

/**
 * Result of bisecting one pair's span.
 */
export type IOutcome = IClearCollisionCheck | ICollisionCheckLimit | ICollisionCheckWitness;
