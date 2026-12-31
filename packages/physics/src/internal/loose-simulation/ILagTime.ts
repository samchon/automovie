import type { IFrameRates } from "../influence/IFrameRates";
import type { ILoosePulled } from "./ILoosePulled";

/** A step of the lag over which its rates are bounded. No curve that something reads has a knot in it. */
export interface ILagTime {
  readonly from: number;

  /** Above `from`. */
  readonly to: number;

  /** What pulls at all points at the begin. */
  readonly begun: ILoosePulled;

  /** The same at the end. */
  readonly ended: ILoosePulled;

  /** Gives how far and how fast a mover goes in that time. */
  readonly movers: (mover: number) => IFrameRates;
}
