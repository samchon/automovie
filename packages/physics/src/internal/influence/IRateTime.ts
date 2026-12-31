import type { IFrameRates } from "./IFrameRates";

/** A time over which the rates of a law are bounded, both of whose ends are read. No curve that the law reads has a knot in it. */
export interface IRateTime {
  readonly from: number;

  /** Above `from`, and still within the time. */
  readonly to: number;

  /** Its length. */
  readonly seconds: number;

  /** Compare the drag with the chord of a flight step instead of a fitted cubic. */
  readonly chord?: boolean;

  /** Frames of the links of each body at the begin. */
  readonly begun: readonly Float64Array[];

  /** The same at the end. */
  readonly ended: readonly Float64Array[];

  /** Gives how far and how fast a link of a body goes in that time. */
  readonly links: (body: number, link: number) => IFrameRates;
}
