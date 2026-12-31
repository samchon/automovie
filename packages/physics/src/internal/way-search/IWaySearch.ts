import type { IAutoMovieWorkObserver } from "@automovie/interface";

import type { AutoMoviePhysicsWaySearch } from "../../services/AutoMoviePhysicsWaySearch";
import type { IClearanceWorkspace } from "../clearance/IClearanceWorkspace";
import type { IWayPair } from "./IWayPair";

/** One request in the form in which its ways are read, with its buffers. */
export interface IWaySearch {
  /** Supplied only to the active search, separate from the prepared data. */
  readonly observer?: IAutoMovieWorkObserver;
  readonly props: AutoMoviePhysicsWaySearch.IProps;
  /** The seconds at which the declared way has a pose. */
  readonly seconds: readonly number[];
  readonly pairs: readonly IWayPair[];
  /** Whether the pairs have ordered end times, for locating the active stage. */
  readonly ordered: boolean;
  /** One over the cost of each freedom. */
  readonly ease: Float64Array;
  /** Metres beyond each gap that are aimed at, and by which one may be missed. */
  readonly slack: number;
  /** Seven numbers for each link at the pose that was placed last. */
  readonly places: Float64Array;
  /** Cached declared poses (`7 * links.length` floats per entry of `seconds`). */
  readonly declaredPlaces: Float64Array;
  readonly work: IClearanceWorkspace;
}
