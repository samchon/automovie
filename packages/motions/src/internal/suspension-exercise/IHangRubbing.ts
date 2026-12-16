import type {
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanSupport,
} from "@automovie/interface";

/** A stance's friction constraint on a bearing effector. */
export interface IHangRubbing {
  /** Its support part. */
  part: IAutoMovieMotionHumanSupport.Part;

  /** The limb bone it bears through. */
  bone: number;

  /** Its friction coefficient. */
  friction: number;

  /** Where it bears, read when a stretch it bears alone is checked. */
  target: IAutoMovieMotionHumanBase.IHoldTarget;

  /** The parameter axis it is refused on. */
  axis: string;
}
