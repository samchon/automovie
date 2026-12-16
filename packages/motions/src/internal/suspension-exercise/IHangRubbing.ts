import type {
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanSupport,
} from "@automovie/interface";

/**
 * A hold whose friction lets it rub along its rail.
 */
export interface IHangRubbing {
  /** The previous stance's second, after which its stance makes the contact; unbounded for the first stance. */
  from: number;

  /** Its own stance's second, by which the contact is made; unbounded for the last stance. */
  to: number;

  /** Its support part. */
  part: IAutoMovieMotionHumanSupport.Part;

  /** The bone it bears through; none for the pelvis. */
  bone: number | undefined;

  /** Its friction coefficient. */
  friction: number;

  /** Where it bears, read when a stretch it bears alone is checked. */
  target: IAutoMovieMotionHumanBase.IHoldTarget;

  /** The parameter axis it is refused on. */
  axis: string;
}
