import type { CollisionWitnessOutcome } from "./CollisionWitnessOutcome";
import type { IPermittedCollisionHit } from "./IPermittedCollisionHit";

/**
 * A permitted pair, or the witness search's outcome.
 */
export type CollisionHitResolution = IPermittedCollisionHit | CollisionWitnessOutcome;
