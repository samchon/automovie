import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPhasesDefault,
  IAutoMovieMotionHumanPose,
} from "@automovie/interface";

/** A held stretch or pose. */
export interface IStretchPose {
  /** The posture held. */
  shape: IAutoMovieMotionHumanPose.IBodyShape;

  /** The hands and the foot held on the performer's own body; none when absent. */
  own?: readonly Omit<
    IAutoMovieMotionHumanBase.ISelfSupportContact<string>,
    "end" | "start"
  >[];
}

export namespace IStretchPose {
  /** What a held stretch or pose is stated from. */
  export interface IProps {
    /** The stretched or lifted side, or a yoga pose's front leg. */
    side: AutoMovieHumanSide;

    /** The other side. */
    other: AutoMovieHumanSide;

    /** The share of each joint's own range it uses. */
    depth: IAutoMovieMotionHumanPhasesDefault;
  }
}
