import type { ICollisionWitness } from "./ICollisionWitness";
import type { IClearCollisionWitness } from "./IClearCollisionWitness";
import type { ICollisionWitnessBudgetRefusal } from "./ICollisionWitnessBudgetRefusal";
import type { IIncompleteCollisionWitness } from "./IIncompleteCollisionWitness";

/**
 * A witness point with its depth, proven clearance, exhausted work, or an
 * incomplete search.
 */
export type CollisionWitnessOutcome = ICollisionWitness | IClearCollisionWitness | ICollisionWitnessBudgetRefusal | IIncompleteCollisionWitness;
