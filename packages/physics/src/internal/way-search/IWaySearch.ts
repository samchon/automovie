import type { AutoMoviePhysicsWaySearch } from "../../services/AutoMoviePhysicsWaySearch";
import type { IClearanceWorkspace } from "../clearance/IClearanceWorkspace";
import type { IWayMiss } from "./IWayMiss";
import type { IWayPair } from "./IWayPair";

/** One search with its buffers and what it has used. */
export interface IWaySearch {
  readonly props: AutoMoviePhysicsWaySearch.IProps;
  readonly pairs: readonly IWayPair[];
  /** One over the cost of each freedom. */
  readonly ease: Float64Array;
  /** Seven numbers for each link at the pose that was placed last. */
  readonly places: Float64Array;
  readonly work: IClearanceWorkspace;
  /** Number of poses that were placed. */
  placed: number;
  /** Whether a pose was refused because all of them were used. */
  spent: boolean;
  /** The way within all rooms whose worst place misses least. */
  nearest: IWayMiss | null;
}
