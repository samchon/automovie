import type { AutoMovieHumanLimb } from "@automovie/interface";

import { prepareMixPreparedJoint } from "../prepareMixPreparedJoint";

/**
 * One joint, by its place in the skeleton.
 */
export interface IJoint {
  /** The limb it moves, if any. */
  limb: AutoMovieHumanLimb | undefined;

  /** Whether the clamp gives a record it issued back. */
  settled: boolean;

  /** Its writer. */
  write: ReturnType<typeof prepareMixPreparedJoint>;
}
