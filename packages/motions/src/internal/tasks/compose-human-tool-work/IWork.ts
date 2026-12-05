import type { IAutoMovieMotionHumanToolWork, IAutoMovieMotionTarget, AutoMovieHumanSide } from "@automovie/interface";

/**
 * What the work names: the tool, the prop and its grip, the work point and
 * the hand.
 */
export interface IWork {
  /**
   * The tool's stroke.
   */
  tool: IAutoMovieMotionHumanToolWork.Kind;

  /**
   * The tool's subject, which lies within reach of the base.
   */
  prop: string;

  /**
   * The tool's grip affordance.
   */
  handle: string;

  /**
   * The work point.
   */
  on: IAutoMovieMotionTarget;

  /**
   * The working hand; the right when absent.
   */
  hand?: AutoMovieHumanSide;

  /**
   * Stroke cycles; `useTool`'s own count when absent.
   */
  cycles?: number;

  /**
   * Where a kneeling base's knee comes down, beside the work; the reverse
   * lunge's place when absent.
   */
  knee?: IAutoMovieMotionTarget;
}
