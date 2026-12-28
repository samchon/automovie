import type {
  IAutoMovieMesh,
  IAutoMovieMetaball,
} from "@automovie/interface";

import type { IAutoMovieRecoveryInput } from "./IAutoMovieRecoveryInput";
import type {
  IAutoMovieRecoveryRegisteredInput,
} from "./IAutoMovieRecoveryRegisteredInput";
import type {
  IAutoMovieRecoveryRegistration,
} from "./IAutoMovieRecoveryRegistration";

/**
 * Editable compact cubic fields. Save this record as JSON.
 *
 * Registration describes the source and its unit. The balls already occupy
 * the registered frame in metres. Fit measurements describe the initial
 * observation and must be measured again after editing.
 */
export interface IAutoMovieRecoveryMetaball {
  version: 1;
  units: "m";
  source: string;
  registration: IAutoMovieRecoveryRegistration;
  policy: IAutoMovieRecoveryMetaball.IPolicy;
  parts: IAutoMovieRecoveryMetaball.IPart[];
}

export namespace IAutoMovieRecoveryMetaball {
  /** One stable component ID per independently editable closed shell. */
  export interface IComponent extends Pick<
    IAutoMovieRecoveryRegisteredInput,
    "vertices" | "triangles"
  > {
    id: string;
  }

  /** The production applies the transform exactly once, before this call. */
  export interface ISource {
    source: string;
    registration: IAutoMovieRecoveryRegistration;
    components: IComponent[];
  }

  /** Positive limits per component, with whole counts for work limits. */
  export interface IPolicy extends Pick<
    IAutoMovieRecoveryInput,
    "exactCoordinateAliases" | "sourceOrientationSign"
  > {
    toleranceMm: number;
    maxElements: number;
    maxIterations: number;
    /** Maximum area strata used in each fitting pass. */
    maxSamples: number;
    /**
     * Density at the centre of every ball, where the surface lies at density one.
     * Without it, the hardness of each ball is fitted.
     *
     * @exclusiveMinimum 1
     */
    hardness?: number;
  }

  /** A missing field records an unresolved component without discarding its ID. */
  export interface IPart {
    id: string;
    field: IAutoMovieMetaball | null;
    termination: Termination;
    iterations: number;
    /** Fraction of sampled area bracketed by the two offset probes. */
    coverage: number;
    /** Dimensionless surface-density RMS on the fit samples. */
    residual: number | null;
    diagnostics: string[];
  }

  export type Termination =
    | "tolerance"
    | "element-limit"
    | "iteration-limit"
    | "stagnation"
    | "invalid"
    | "cancelled";

  /** Independent meshes in metres, in artifact order. */
  export interface IReplay {
    artifact: IAutoMovieRecoveryMetaball;
    parts: ISurface[];
  }

  export interface ISurface {
    id: string;
    mesh: IAutoMovieMesh | null;
    /** Core extraction findings, independent of the saved fit diagnostics. */
    extraction: string[];
    /** Maximum absolute density error at generated triangle centroids. */
    extractionResidual: number | null;
  }

  /** One row per ID in the union of observed and reconstructed components. */
  export interface IComparison {
    id: string;
    topology: string[];
    sourceToMesh: IDeviation | null;
    meshToSource: IDeviation | null;
  }

  /** Sampled point-to-triangle distances. Missing targets have no distances. */
  export interface IDeviation {
    rmsMm: number | null;
    p95Mm: number | null;
    maximumMm: number | null;
    areaMm2: number;
    uncoveredMm2: number;
  }
}
