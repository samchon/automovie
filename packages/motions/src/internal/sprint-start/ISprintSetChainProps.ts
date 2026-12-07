import type { ISprintSetChainPoint } from "./ISprintSetChainPoint";

/** Segment lengths and admissible reach for the sagittal sprint set. */
export interface ISprintSetChainProps {
  /**
   * The front ankle on its block.
   */
  ankle: ISprintSetChainPoint;

  /**
   * The wrists' midpoint over the laid hands.
   */
  wrist: ISprintSetChainPoint;

  /**
   * The thigh, hip joint to knee, metres.
   */
  thigh: number;

  /**
   * The shank, knee to ankle, metres.
   */
  shank: number;

  /**
   * The trunk, the hip joints' midpoint to the shoulders', metres.
   */
  trunk: number;

  /**
   * The arms' reach, shoulder to wrist, metres.
   */
  arm: number;

  /**
   * The front knee's included angle, degrees.
   */
  knee: number;

  /**
   * The front hip's included angle between the knee and the shoulders,
   * degrees.
   */
  hip: number;
}
