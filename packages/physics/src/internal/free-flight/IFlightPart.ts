import type { IFlightMark } from "./IFlightMark";
import type { IFlightWay } from "./IFlightWay";

/** One movement of a walk, with what holds for it. */
export interface IFlightPart {
  readonly way: IFlightWay;
  readonly mark: IFlightMark;
}
