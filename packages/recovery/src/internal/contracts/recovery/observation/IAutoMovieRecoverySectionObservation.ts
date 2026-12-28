import type {
  IAutoMovieContourLoft64,
  IAutoMoviePlaneFrame,
} from "@automovie/interface";

import type {
  IAutoMovieMeshPlaneContour,
} from "../curve/IAutoMovieMeshPlaneContour";
import type {
  IAutoMovieRecoveryMeshSections,
} from "../geometry/IAutoMovieRecoveryMeshSections";
import type {
  AutoMovieRecoveryBudgetCallback,
} from "../reconstruction/AutoMovieRecoveryBudgetCallback";
import type {
  IAutoMovieRecoveryInput,
} from "../reconstruction/IAutoMovieRecoveryInput";
import type {
  IAutoMovieRecoverySourceLineage,
} from "../reconstruction/IAutoMovieRecoverySourceLineage";

/**
 * Callable boundary for observing and fitting all contours on one admitted
 * physical plane.
 */

export namespace IAutoMovieRecoverySectionObservation {
  /**
   * Input `input` of the operation: Observe a prepared plane cut, fit each
   * usable open or closed contour in millimetres and retain local contact and
   * fit diagnostics.
   */
  export interface IInput {
    /** Signed millimetre station along the registered source's cutting normal. */
    coordinateMm: number;

    /** Registered plane frame already translated to this station. */
    plane: IAutoMoviePlaneFrame;

    /**
     * Raw cut contours and any exact source provenance from the prepared
     * slicer.
     */
    contours: IAutoMovieMeshPlaneContour[];

    /**
     * Original source-face sets under the edge numbers of the prepared source
     * incidence.
     */
    faceEdges: ReadonlyMap<number, ReadonlySet<number>>;

    /** Original source-face sets keyed by source vertex address. */
    vertexFaces: ReadonlyMap<number, ReadonlySet<number>>;

    /**
     * Admitted material orientation and source geometry evidence for closed
     * winding.
     */
    orientation: (
      plane: IAutoMoviePlaneFrame,
      polyline: IAutoMovieMeshPlaneContour,
    ) => number;

    /**
     * Physical fit tolerance, per-curve span budget and corner threshold in
     * degrees.
     */
    policy: Pick<
      IAutoMovieRecoveryInput,
      "cornerDegrees" | "toleranceMm" | "maxSpans"
    >;

    /**
     * What the cut of a level already knows of each contour, in the order of
     * `contours`. Omitted for a cut that finds its faces from the points.
     */
    level?: IInputLevel;

    /** Optional curve name prefix, with section used when omitted. */
    name?: string;

    /**
     * Callback for each raw contour's observed source support and eventual
     * publication outcome.
     */
    onSourceLineage?: (
      observation: IAutoMovieRecoverySourceLineage,
    ) => AutoMovieRecoveryBudgetCallback.ICheckpointStatus;

    /**
     * Callback for the internal accepted-span witness of a successfully fitted
     * contour.
     */
    onAcceptedFit?: (trace: IInputOnAcceptedFitTrace) => void;
  }

  /**
   * Result of the operation: Observe a prepared plane cut, fit each usable open
   * or closed contour in millimetres and retain local contact and fit
   * diagnostics.
   */
  export interface IResult {
    /** Physical section and its fitted closed-loop coefficients. */
    section: IAutoMovieContourLoft64.ISection;

    /**
     * Station report with closed quality, open fits, contact points and
     * diagnostics.
     */
    report: IAutoMovieRecoveryMeshSections["reports"][number];

    /** Original source vertex support sets aligned with successful closed loops. */
    supports: Set<number>[];

    /** Original source face support sets aligned with successful closed loops. */
    faces: Set<number>[];

    /** Original source face support sets aligned with the report's open fits. */
    open: Set<number>[];

    /**
     * Original face support sets for open, degenerate or failed source
     * observations.
     */
    defects: Set<number>[];

    /** Count of physical point observations incorporated by successful fits. */
    observations: number;

    /** Count of cubic spans across the successful open and closed fits. */
    spans: number;
  }

  /** Faces and breaks of the contours of one level. */
  export interface IInputLevel {
    /** Source faces each contour runs through. */
    faces: readonly ReadonlySet<number>[];

    /**
     * Places in each contour's points where the curves of the level part. The
     * pieces between them are fitted alone, so that curves share them exactly.
     */
    breaks: readonly (readonly number[])[];
  }

  /** The `spans` of the `trace` argument of `onAcceptedFit` of `IInput`. */
  export interface IInputOnAcceptedFitTraceSpan {
    /** Original accepted cubic span index within the fitted curve. */
    span: number;

    /** Index of the first sample used for this span in fitted point order. */
    first: number;

    /** Index of the last sample used for this span in fitted point order. */
    last: number;

    /**
     * Local fitted parameter values reported by the accepted-span callback in
     * sample order.
     */
    parameters: number[];
  }

  /** The `trace` argument of `onAcceptedFit` of `IInput`. */
  export interface IInputOnAcceptedFitTrace {
    /** Original raw contour ordinal, including any contours whose fits failed. */
    contourIndex: number;

    /**
     * Whether the observer reversed the fit sample order to align the contour
     * winding.
     */
    reversed: boolean;

    /**
     * Accepted cubic span indices and their corresponding fitted sample
     * positions.
     */
    spans: Array<IInputOnAcceptedFitTraceSpan>;
  }
}
