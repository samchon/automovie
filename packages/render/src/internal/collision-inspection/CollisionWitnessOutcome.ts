import type { IClearCollisionWitness } from "./IClearCollisionWitness";
import type { ICollisionWitness } from "./ICollisionWitness";
import type { ICollisionWitnessBudgetRefusal } from "./ICollisionWitnessBudgetRefusal";
import type { IIncompleteCollisionWitness } from "./IIncompleteCollisionWitness";

/**
 * A witness point with its depth, a pair that lies in each other no deeper
 * than it may, exhausted work, or an incomplete search.
 */
export type CollisionWitnessOutcome = ICollisionWitness | IClearCollisionWitness | ICollisionWitnessBudgetRefusal | IIncompleteCollisionWitness;
