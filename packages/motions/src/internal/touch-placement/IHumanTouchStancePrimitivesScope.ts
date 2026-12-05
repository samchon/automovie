import type {
  IAutoMovieMotionHumanLeanInto,
  IAutoMovieMotionHumanRise,
  IAutoMovieMotionHumanTouchStance,
} from "@automovie/interface";

import type { IHumanTouchStanceMoves } from "./IHumanTouchStanceMoves";

/**
 * What a solved touch stance writes its primitives from.
 */
export interface IHumanTouchStancePrimitivesScope {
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
   * The girdle's lift, degrees.
   */
  girdle: number;

  /**
   * The heels' rise, degrees.
   */
  raise: number;

  /**
   * The trunk's turn, degrees.
   */
  turn: number;

  /**
   * Whether the stance leans.
   */
  leaning: boolean;

  /**
   * The lean on the turned trunk.
   */
  lean: IAutoMovieMotionHumanLeanInto.ILean;

  /**
   * The lean's pitch at the stroke's start.
   */
  arrival: number;

  /**
   * The girdle and heel move (`motionHumanTouchStanceMoves`).
   */
  moved: IHumanTouchStanceMoves["moved"];

  /**
   * The trunk's turn (`motionHumanTouchStanceMoves`).
   */
  twisted: IHumanTouchStanceMoves["twisted"];

  /**
   * The raised feet's fit (`motionHumanTouchStanceMoves`).
   */
  planted: IHumanTouchStanceMoves["planted"];
}
