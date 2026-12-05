import type { IAutoMovieMotionHumanSupport, IAutoMovieVector3 } from "@automovie/interface";

import type { HoldKind } from "./HoldKind";
import type { ILoad as ITreeClimbRouteLoad } from "./ILoad";

/**
 * A staged hold.
 */
export interface IHold {
  /**
   * The body part.
   */
  part: IAutoMovieMotionHumanSupport.IContact["part"];

  /**
   * How it touches.
   */
  kind: HoldKind;

  /**
   * The staged point's name.
   */
  key: string;

  /**
   * The point, world metres.
   */
  point: IAutoMovieVector3;

  /**
   * Its surface's outward normal.
   */
  normal: IAutoMovieVector3;

  /** Whether the hold bears on the floor beneath the tree. */
  ground?: true;

  /**
   * The branch it loads and how far out, or undefined on the bole or the
   * ground.
   */
  branch?: ITreeClimbRouteLoad;
}
