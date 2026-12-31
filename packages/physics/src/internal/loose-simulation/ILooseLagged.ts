import type { ILooseState } from "./ILooseState";

/** Where all points that follow come over a time if no solid is met. */
export interface ILooseLagged {
  /** The state at the begin, with what is tied at its place there. */
  readonly begun: ILooseState;

  /** Three numbers for each point at the end, each at its distance from the next one. */
  readonly places: Float64Array;

  /** Metres per second at the end. None changes a distance. */
  readonly speeds: Float64Array;
}
