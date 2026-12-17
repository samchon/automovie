import type {
  IAutoMoviePose,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { IHumanBodyFitExterior } from "../body-fit/exterior/IHumanBodyFitExterior";
import type { IHumanFitPairsPair } from "../body-fit/pairs/IHumanFitPairsPair";
import type { ISupportStationIntersection } from "./ISupportStationIntersection";

/**
 * What an interval between fixed stations keeps clear besides its stations.
 *
 * The action that solved the keys states it: the fixtures its keys were fitted
 * clear of, the pairs of the body's own segments its stances bring together,
 * and the reading of a displayed pose by the allowances that action is checked
 * against.
 */
export interface ISupportStationClearance {
  /** The fixtures a refitted instant keeps every body collider out of. */
  exterior: IHumanBodyFitExterior;

  /**
   * The pairs of the body's own segments a refitted instant keeps apart besides
   * the body fit's own deep-fold pairs, so the refit can clear what the reading
   * finds.
   */
  pairs: readonly IHumanFitPairsPair[];

  /** Optionally retain a near-limit fixture contact for curve refinement. */
  intersection(
    pose: IAutoMoviePose,
    refine?: boolean,
  ): ISupportStationIntersection | undefined;

  /** Least time to exhaust any clearance at the supplied surface speed bounds. */
  room(speed: (bone: string) => number, maximum: number, error: number): (
    time: number, radius: number, read: () => IAutoMovieResolvedBones,
  ) => number;
}
