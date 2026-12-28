import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type {
  IAutoMovieRecoveryError,
} from "../../errors/IAutoMovieRecoveryError";
import type {
  AutoMovieRecoveryRefusalCode,
} from "./AutoMovieRecoveryRefusalCode";
import type {
  IAutoMovieRecoveryDiskChart,
} from "./IAutoMovieRecoveryDiskChart";
import type {
  IAutoMovieRecoveryFeatureChartCuts,
} from "./IAutoMovieRecoveryFeatureChartCuts";

/**
 * Prepare privately cut feature banks for a common four-arc boundary network.
 * Unique occurrence keys guide auxiliary cuts; repeated physical keys retain
 * source identity without welding private fans. Every output remains an
 * observation chart. Closed components and failed topology or disk admissions
 * stay unsupported.
 */

export namespace IAutoMovieRecoveryFeatureChartPreparation {
  /**
   * Input `input` of the operation: Prepare privately cut feature banks for a
   * common four-arc boundary network.
   */
  export interface IInput extends IAutoMovieRecoveryFeatureChartCuts.IInput {
    /**
     * Caller-assigned stable semantic identity retained in generated
     * coefficient and observation records.
     */
    name: string;

    /**
     * Declared turning-angle threshold in degrees for preserving an independent
     * corner tangent.
     */
    cornerDegrees: number;

    /**
     * Positive integer ceiling on prepared charts, including pieces split by
     * declared features.
     *
     * @exclusiveMinimum 0
     */
    maxCharts: number;
  }

  /**
   * Result of the operation: Prepare privately cut feature banks for a common
   * four-arc boundary network.
   */
  export interface IResult {
    /**
     * Prepared or fitted source charts in deterministic observation order,
     * including each independently retained feature piece.
     */
    charts: IResultChart[];

    /**
     * Chart preparation refusals with original source ownership and explicit
     * reasons; no substitute chart is emitted.
     */
    unsupported: IResultUnsupportedItem[];

    /** Settings that had no meaning, each with the value assumed for it. Absent when all had one. */
    findings?: readonly IAutoMovieRecoveryError.IAdmission[];

    /**
     * Number of admitted crease arcs used to split the source observation
     * charts.
     */
    featureArcs: number;

    /**
     * Reported upper displacement introduced by admitted source-chart
     * subdivision, in millimetres.
     */
    observationDisplacementUpperMm: number;

    /**
     * Observed admission failures and qualification limits in production order;
     * an empty array adds no extra certificate.
     */
    diagnostics: string[];
  }

  /** One element of `charts` of `IResult`. */
  export interface IResultChart {
    /**
     * Caller-assigned stable semantic identity retained in generated
     * coefficient and observation records.
     */
    name: string;

    /**
     * Borrowed physical positions in the registered millimetre frame; indices
     * in triangles address this array.
     */
    verticesMm: Readonly<AutoMovieVector3Tuple>[];

    /**
     * Oriented triangle vertex-index triples addressing the paired position
     * array; indices are not control IDs.
     */
    triangles: [number, number, number][];

    /**
     * Per-vertex physical incidence identities shared only under declared
     * source equality.
     */
    physicalKeys: string[];

    /**
     * Four ordered chart-boundary vertex paths in the chart owner's fixed side
     * convention; indices address verticesMm.
     */
    sides: [number[], number[], number[], number[]];

    /**
     * Admitted new boundary vertices with original edge identities and explicit
     * interpolation fractions.
     */
    insertions: IAutoMovieRecoveryDiskChart.IResult["insertedBoundaryVertices"];

    /**
     * Original source-face ordinals belonging to this observed chart or
     * feature.
     */
    sourceFaces: number[];
  }

  /** One element of `unsupported` of `IResult`. */
  export interface IResultUnsupportedItem {
    /** Stable identity of the observed or prepared chart. */
    chart: string;
    /** Why the piece was not prepared, for a program to branch on. */
    code: AutoMovieRecoveryRefusalCode;
    /** The same cause as a sentence for a person. */
    reason: string;
    /**
     * Original source-face ordinals belonging to this observed chart or
     * feature.
     */
    sourceFaces: number[];
  }
}
