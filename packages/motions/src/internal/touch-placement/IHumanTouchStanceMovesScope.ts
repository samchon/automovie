import type {
  IAutoMovieMotionHumanRise,
  IAutoMovieMotionHumanTouchStance,
} from "@automovie/interface";

import type { HumanTouchStanceMovesShoulder } from "./HumanTouchStanceMovesShoulder";

/**
 * What a touch stance builds its posture moves from.
 */
export interface IHumanTouchStanceMovesScope {
  /**
   * The stance's props.
   */
  props: IAutoMovieMotionHumanTouchStance.IProps;

  /**
   * The body.
   */
  body: IAutoMovieMotionHumanTouchStance.IProps["body"];

  /**
   * The feet the heels rise on; none when absent.
   */
  feet: IAutoMovieMotionHumanRise.Stance | undefined;

  /**
   * The working arm's shoulder girdle.
   */
  shoulder: HumanTouchStanceMovesShoulder;
}
