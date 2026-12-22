import type { AutoMovieGeometryOutwardIntervalOperations as Outward } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

/** Certified signed support-hull margin evaluation against one declared tolerance. */
export interface ISupportMarginEvaluation {
  /** Nominal signed margin in metres (positive strictly inside, negative outside). */
  readonly margin: number;

  /** Certified outward enclosure `[lo, hi]` of the signed margin in metres. */
  readonly enclosure: Outward.IOutwardInterval;

  /** Declared support tolerance used for admission, in metres. */
  readonly tolerance: number;

  /**
   * Certified admission verdict:
   * - `"supported"`: `enclosure[0] >= -tolerance`
   * - `"unsupported"`: `enclosure[1] < -tolerance`
   * - `"undecided"`: enclosure straddles `-tolerance`
   * - `"missingEvidence"`: support hull is empty
   */
  readonly status: "supported" | "unsupported" | "undecided" | "missingEvidence";

  /** 2D XZ convex hull vertices in counter-clockwise order. */
  readonly hull: readonly IAutoMovieVector3[];

  /** Nearest point on the hull boundary in XZ. */
  readonly nearestPoint: IAutoMovieVector3;

  /** Outward unit normal in XZ pointing from hull interior toward exterior. */
  readonly outwardNormal: IAutoMovieVector3;
}
