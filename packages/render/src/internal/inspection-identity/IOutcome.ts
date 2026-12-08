import type { IClearCollisionCheck } from "./IClearCollisionCheck";
import type { ICollisionCheckLimit } from "./ICollisionCheckLimit";
import type { ICollisionCheckWitness } from "./ICollisionCheckWitness";

/**
 * Result of bisecting one pair's span.
 */
export type IOutcome = IClearCollisionCheck | ICollisionCheckLimit | ICollisionCheckWitness;
