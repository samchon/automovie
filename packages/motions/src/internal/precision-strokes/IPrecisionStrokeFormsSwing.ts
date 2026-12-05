import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { IPrecisionStrokeFormsForm } from "./IPrecisionStrokeFormsForm";

/**
 * What a stroke's swing is laid from.
 */
export interface IPrecisionStrokeFormsSwing {
  /**
   * The striker's body.
   */
  body: IAutoMovieMotionHumanBody;

  /**
   * The row's form.
   */
  form: IPrecisionStrokeFormsForm;

  /**
   * The striking hand.
   */
  side: AutoMovieHumanSide;

  /**
   * The implement as the striking hand holds it, or the bare hand.
   */
  tool: IAutoMovieMotionHumanStrikingHeld.ITool;

  /**
   * Where the working point meets the ball, world metres.
   */
  contact: IAutoMovieVector3;

  /**
   * The shot's horizontal direction, unit.
   */
  direction: IAutoMovieVector3;

  /**
   * The stance the stroke enters from: its root and its facing.
   */
  entry: IAutoMovieMotionHumanPosture;

  /**
   * The striking shoulder at that stance, world metres.
   */
  shoulder: IAutoMovieVector3;
}
