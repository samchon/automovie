import type { IWayCurve } from "./IWayCurve";

/** A way whose readings keep all that is asked. */
export interface IWayFound {
  readonly curve: IWayCurve;
  /** Least distance beyond the gaps, metres. */
  readonly least: number;
}
