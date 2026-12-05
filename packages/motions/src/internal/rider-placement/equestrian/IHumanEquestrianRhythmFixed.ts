import type { IHumanEquestrianRhythmJump } from "./IHumanEquestrianRhythmJump";
import type { IHumanEquestrianRhythmLook } from "./IHumanEquestrianRhythmLook";

/**
 * What the rhythm reads of the ride before any second.
 */
export interface IHumanEquestrianRhythmFixed {
  /**
   * The jump, if any.
   */
  jump?: IHumanEquestrianRhythmJump;

  /**
   * The look back, if any.
   */
  look?: IHumanEquestrianRhythmLook;
}
