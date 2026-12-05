import type { IAutoMovieVector3 } from "@automovie/interface";

/*
 * The held tool's geometry in the hand's own rest frame, and one instant of a
 * swing it places (`HumanPolo`).
 */
/**
 * A held tool in the hand's rest frame.
 */
export interface IHumanPoloHandHand {
  /**
   * Where the fingers point at rest, unit.
   */
  fingers: IAutoMovieVector3;

  /**
   * The tool's axis at rest, made square to the fingers, unit.
   */
  shaft: IAutoMovieVector3;

  /**
   * The working point from the wrist along the fingers, metres.
   */
  along: number;

  /**
   * The working point from the wrist along the tool's axis, metres.
   */
  out: number;

  /**
   * The working point from the wrist across both, along the fingers cross the
   * axis, metres.
   */
  across: number;
}
