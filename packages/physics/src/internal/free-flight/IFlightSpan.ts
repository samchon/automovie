import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import type { IFlightWay } from "./IFlightWay";

/** One interval of free flight and the greatest errors anywhere within it. */
export interface IFlightSpan {
  readonly way: IFlightWay;
  readonly from: number;
  readonly to: number;
  readonly apart: AutoMoviePhysicsInfluencePreparing.IApart;
}
