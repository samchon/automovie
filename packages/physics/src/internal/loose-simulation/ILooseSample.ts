import type { ILooseState } from "./ILooseState";

/** The movement at one second, as it is stored later. */
export interface ILooseSample extends Pick<
  ILooseState,
  "places" | "speeds" | "rigids" | "turns"
> {
  /** Second. */
  readonly second: number;

  /** Whether what is known counts as it was before this second or as it goes on. */
  readonly side: "left" | "right";

  /** Speed of each coordinate of a loose joint, radians or metres per second. */
  readonly swings: Float64Array;
}
