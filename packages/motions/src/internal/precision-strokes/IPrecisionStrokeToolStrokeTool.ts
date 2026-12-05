import type {
  IAutoMovieMotionHumanStrikingBlade,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * Companion types of `precisionStrokeTool`.
 */
/**
 * A precision stroke's tool.
 */
export interface IPrecisionStrokeToolStrokeTool {
  /**
   * The tool in the striking hand's grip frame, its axis squared to the face.
   */
  tool: IAutoMovieMotionHumanStrikingHeld.ITool;

  /**
   * The working face's outward direction in the hand bone's frame.
   */
  face: IAutoMovieVector3;

  /**
   * The second hand's place on the handle; null when no second hand holds it.
   */
  support: IAutoMovieMotionHumanStrikingBlade.ISupport | null;
}
