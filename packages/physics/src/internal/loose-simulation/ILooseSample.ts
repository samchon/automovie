import type { ILooseState } from "./ILooseState";

/** The movement at one second, as it is stored later. */
export interface ILooseSample extends Pick<ILooseState, "places" | "speeds" | "rigids" | "turns"> {
  /** Second. */
  readonly second: number;

  /** Speed of each coordinate of a loose joint, radians or metres per second. */
  readonly swings: Float64Array;
}
