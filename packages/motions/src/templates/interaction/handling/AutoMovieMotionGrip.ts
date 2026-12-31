import { grip } from "../../../internal/handling/grip";
import type { AutoMovieMotionClosing } from "../../../primitives/closing/AutoMovieMotionClosing";

/**
 * How the digits of a hand come round a thing, for the acts that hold it.
 *
 * Where the digits come to lie follows from the thing, so one statement fits things and hands of
 * every size.
 */
export namespace AutoMovieMotionGrip {
  /** Which digits of whose hand close on what, how deep they press and when they open. */
  export type ICloses = grip.ICloses;

  /** A cupped opening for the selected digits, with simultaneous closure and no thumb opposition. */
  export const CUPPED = grip.CUPPED;

  /** A shape that a hand often takes. */
  export type Shape = grip.Shape;

  /**
   * Digits that close on a body until each segment touches it or has the angles of a shape, and
   * open again when the hold ends.
   *
   * @returns What `AutoMovieMotionClosing` and the acts that hold a thing take as their grasp.
   */
  export function closes(props: ICloses): AutoMovieMotionClosing.IGrasp {
    return grip.closes(props);
  }
}
