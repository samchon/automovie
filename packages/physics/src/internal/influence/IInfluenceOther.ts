import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";

/** Another law that shapes what an influence does. */
export interface IInfluenceOther {
  /** When it is there. */
  readonly during: IAutoMovieMotionInterval;

  /** The frame that is read of it, or `null` for none. */
  readonly frame: AutoMoviePhysicsInfluencePreparing.IFrame | null;

  /** The curve that is read of it, or `null` for none. */
  readonly curve: IAutoMovieStagedCurve | null;
}
