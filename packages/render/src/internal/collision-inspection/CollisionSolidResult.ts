import type { IAvailableCollisionSolid } from "./IAvailableCollisionSolid";
import type { ICollisionWitnessBudgetRefusal } from "./ICollisionWitnessBudgetRefusal";
import type { IIncompleteCollisionWitness } from "./IIncompleteCollisionWitness";

export type CollisionSolidResult = IAvailableCollisionSolid | ICollisionWitnessBudgetRefusal | IIncompleteCollisionWitness;
