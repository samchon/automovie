import type { IFrameBound } from "./IFrameBound";
import type { IFrameGap } from "./IFrameGap";

/** A frame at the begin of a time, how it goes from there, and how far another state of the body moves it. */
export interface IMovedFrame {
  /** Eighteen numbers at the begin. */
  readonly frame: Float64Array;

  /** How far it differs in the other state, at the same second. */
  readonly moved: IFrameGap;

  /** How far and how fast it goes over the time. */
  readonly goes: IFrameBound;
}
