import type { IAutoMovieInstantReference } from "@automovie/interface";

import type { IAutoMovieMotionJoin } from "../../primitives/act/IAutoMovieMotionJoin";
import type { IAutoMovieMotionStart } from "../../primitives/act/IAutoMovieMotionStart";
import type { AutoMovieMotionPassage } from "../../primitives/passage/AutoMovieMotionPassage";
import type { AutoMovieMotionReach } from "../../primitives/target/AutoMovieMotionReach";
import type { AutoMovieMotionStrike } from "../../primitives/target/AutoMovieMotionStrike";

/** A blow of a whole body. */
export interface IDelivered extends AutoMovieMotionStrike.IStrike {
  /** What holds the thing that strikes, from the begin on. Empty where an end of the body strikes. */
  readonly grips: readonly IAutoMovieMotionJoin[];

  /** Until when it is held. `null`, to the end of the staging. */
  readonly holds: IAutoMovieInstantReference | null;

  /**
   * How the body goes from the begin on: a step, a lunge and the way back, a pivot, a whole turn,
   * a run-up, a stride or a jump. An end that touches there is no bearing of the act. Its beat
   * `high` is the moment `goes/high` of the act, so a blow in the air has that moment as
   * `delivery`. `null`, the bearings alone bear the body.
   */
  readonly goes: Omit<AutoMovieMotionPassage.ICourse, keyof IAutoMovieMotionStart> | null;

  /** What else is held up from its own arrival to the end of the act, such as the other fist or a shield, counted from the begin. */
  readonly raises: readonly AutoMovieMotionReach.IThrough.IPlace[];

  /** Where ends go when the blow has run out, counted from `finish`. Empty, further statements or nobody say it. */
  readonly returns: readonly AutoMovieMotionReach.IThrough.IPlace[];
}
