import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type {
  IAutoMovieRecoveryScalarWindow,
} from "../reconstruction/IAutoMovieRecoveryScalarWindow";
import type {
  IAutoMovieRecoveryAtlasTessellation,
} from "./IAutoMovieRecoveryAtlasTessellation";

/**
 * Evaluated source geometry, automatic levels and bounded atlas-observation
 * policy.
 */
export interface IAutoMovieRecoveryAtlasObservationInput {
  /** Borrowed evaluated source positions, millimetres. */
  verticesMm: readonly Readonly<AutoMovieVector3Tuple>[];

  /** Borrowed oriented source faces addressing verticesMm. */
  triangles: readonly (readonly [number, number, number])[];

  /** Source projection direction used by the scalar chart. */
  axis: Readonly<AutoMovieVector3Tuple>;

  /**
   * Automatic saved scalar levels in millimetres; adjacent values delimit
   * slabs.
   */
  levelsMm: readonly number[];

  /**
   * Optional work-priority ordering of saved slab ordinals. Slabs that it
   * leaves out follow in source order.
   */
  intervalOrder?: readonly number[];

  /**
   * Optional millimetre scalar window selecting intersecting complete saved
   * slabs.
   */
  scalarWindowMm?: Readonly<IAutoMovieRecoveryScalarWindow>;

  /** Optional original source-face ordinals prioritized within selected work. */
  priorityFaces?: readonly number[];

  /**
   * Whether exact equal-position aliases establish source incidence without
   * moving positions.
   */
  exactCoordinateAliases: boolean;

  /** Physical curve/surface fitting tolerance, millimetres. */
  toleranceMm: number;

  /** Maximum fitted spans per chart boundary curve. */
  maxSpans: number;

  /**
   * Source crease/corner turn threshold in degrees, strictly between 0 and 180.
   *
   * @exclusiveMinimum 0
   * @exclusiveMaximum 180
   */
  cornerDegrees: number;

  /** Maximum coefficient patches in one chart. */
  maxPatchesPerChart: number;

  /** Maximum numerical fitting iterations per chart. */
  maxIterations: number;

  /**
   * Optional maximum observation-row population per chart; omission sets no
   * limit.
   */
  maxObservationRowsPerChart?: number;

  /**
   * Optional maximum adaptive refinements per chart; omission sets no limit.
   */
  maxRefinementsPerChart?: number;

  /** Maximum number of selected source slabs to visit. */
  maxIntervals: number;

  /**
   * Maximum number of selected private charts retained for the common boundary
   * pass.
   */
  maxCharts: number;

  /**
   * When true, publish the admitted chart inventory without coefficient
   * fitting; omission selects ordinary fitting.
   */
  inventoryOnly?: boolean;

  /**
   * Length in millimetres by which an error of the slope counts beside an error
   * of the position: a slope wrong by one per cent weighs as much as a point
   * wrong by one per cent of this length. Omission fits the positions alone.
   *
   * @minimum 0
   */
  physicalGradientLengthMm?: number;

  /** Caller-supplied topology domain for the generated coefficient atlas. */
  topologyDomain: string;

  /** Physical tessellation tolerance and finite emission budgets. */
  tessellation: IAutoMovieRecoveryAtlasTessellation;
}
