import type { IHumanEquestrianRhythmStride } from "./IHumanEquestrianRhythmStride";

/**
 * What the rhythm reads at a second.
 */
export interface IHumanEquestrianRhythmInput {
  /**
   * Ride seconds.
   */
  t: number;

  /**
   * The stride under way, if any.
   */
  stride?: IHumanEquestrianRhythmStride;
}
