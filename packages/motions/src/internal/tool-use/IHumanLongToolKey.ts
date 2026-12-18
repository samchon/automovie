import type { IAutoMovieMotionFrameTarget } from "@automovie/interface";

/** A pose a long tool passes in each stroke. */
export interface IHumanLongToolKey {
  /** What happens there. */
  name:
    | "raised"
    | "contact"
    | "drive"
    | "lever"
    | "lift"
    | "throw"
    | "pull"
    | "carry";

  /** Seconds from this key to the next. */
  seconds: number;

  /** The end of the tool that is placed: its working face or its grip. */
  site: "face" | "grip";

  /** Where it is placed, the line from the grip to the face along +Z. */
  target: IAutoMovieMotionFrameTarget;

  /** Whether the tool's line is left to the arms. */
  free?: true;

  /** The leading hand's share of the way from the grip to the face. */
  slide: number;
}
