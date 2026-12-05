import type { IAutoMovieVector3, IAutoMovieMotionHumanTouchForm } from "@automovie/interface";
import type { HumanTouchLying } from "./HumanTouchLying";

/**
 * How a touch lays its hand (`lay`).
 */
export interface IHumanTouchLaid {
  /**
   * What the effector's along axis lies on
   * (`AutoMovieMotionHumanTouch.ITouch.lay`).
   */
  lay: HumanTouchLying;

  /**
   * With `limb`, the touched limb's long axis, world.
   */
  axis?: IAutoMovieVector3;

  /**
   * The travel's tangent.
   */
  tangent: IAutoMovieMotionHumanTouchForm.Tangent;
}
