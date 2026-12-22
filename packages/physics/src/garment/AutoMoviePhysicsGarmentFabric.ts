import type {
  IAutoMovieGarmentFabric,
  IAutoMovieGarmentPattern,
  IAutoMovieGarmentTopology,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareGarmentFabric } from "../internal/garment-fabric/prepareGarmentFabric";

/** Orthotropic flat-reference shell and homogeneous coupon measurements. */
export namespace AutoMoviePhysicsGarmentFabric {
  export type Result<T> = IAutoMovieResult<T, IAutoMovieGeometryError, null>;

  export interface IMetric {
    /** Current length per material metre along each yarn. */
    readonly warp: number;
    readonly weft: number;
    /** Signed change from a right angle in radians, positive for acute angles. */
    readonly shear: number;
    readonly areaRatio: number;
  }

  export interface IEnergy {
    /** Stored energies in joules. */
    readonly membrane: number;
    readonly bending: number;
    /** Part of the bending energy on faces incident on a free edge, joules. */
    readonly boundaryBending: number;
  }

  export interface IMeasurement extends IEnergy {
    readonly metrics: readonly IMetric[];
    /** External holding forces in newtons per particle, excluding gravity. */
    readonly reactions: readonly IAutoMovieVector3[];
  }

  /** Independent working storage for one equilibrium or response solve. */
  export interface IPotential {
    /**
     * Joules per particle that one percent of yarn strain stores in its smallest face.
     * An error of a solve below it stays invisible in every strain that is read.
     */
    readonly resolution: Float64Array;
    /** Metres by which one percent of strain lengthens the shortest side of a face. */
    readonly blur: number;
    /** Largest tensile strain of each face in any direction, zero where it is slack. */
    readonly tension: (xyz: Float64Array) => Float64Array;
    /** Tensile strain up to which no stretch limit acts, zero without a limit. */
    readonly loose: number;
    /** The stretch limit as a tensile strain, infinite without one. */
    readonly stretch: number;
    /**
     * Keep in each face the stress that the stretch limit gives at these positions, so
     * that the next solve holds a face beyond the limit closer to it.
     */
    readonly hold: (xyz: Float64Array) => void;
    /** Evaluate a line search candidate without differentiating the shell. */
    readonly energy: (xyz: Float64Array) => Result<IEnergy>;
    /**
     * Write the elastic energy gradient in newtons for packed XYZ metres.
     * Use disjoint arrays. The caller owns orientation and contact tests.
     * Discard the gradient on refusal.
     */
    readonly evaluate: (
      xyz: Float64Array,
      gradient: Float64Array,
    ) => Result<IEnergy>;
    /**
     * Emit the positive semidefinite tangent in N/m at a pose that
     * `evaluate` admits, as row-major 3 by 3 particle blocks with the row
     * at or above the column's index. The block's storage is reused.
     */
    readonly tangent: (
      xyz: Float64Array,
      block: (row: number, column: number, values: Float64Array) => void,
    ) => void;
    /**
     * Optional sparse positive semidefinite tangent preconditioner retaining
     * the membrane blocks, and on the diagonal the flat sheet's bending when bending
     * stiffness is negligible relative to membrane stiffness. It avoids 2-ring fill in
     * sparse factorization while exact energy and gradient remain unchanged.
     */
    readonly preconditioner?: (
      xyz: Float64Array,
      block: (row: number, column: number, values: Float64Array) => void,
    ) => void;
  }

  export interface IStep {
    readonly mode: "warp" | "weft" | "shear";
    /** Green axial strain or twice the Green shear component. */
    readonly strain: number;
    /** Conjugate load per rest width in N/m, constant over the step. */
    readonly load: number;
    /**
     * Step duration in seconds.
     *
     * @exclusiveMinimum 0
     */
    readonly duration: number;
    /**
     * Maximum absolute load imbalance in N/m.
     *
     * @minimum 0
     */
    readonly tolerance: number;
  }

  export interface IResponse {
    readonly strain: number;
    readonly residual: number;
  }

  export interface IPrepared {
    readonly fabric: IAutoMovieGarmentFabric;
    /** Faces where the six-point fit is singular or amplifies angular errors excessively. */
    readonly averagedFaces: readonly number[];
    /**
     * Free edges lacking an interior stencil in their chart, by incident face.
     * The observable hinge loads still apply. A one-cell strip cannot resolve
     * curvature across its width. Subdivide before solving for a drape.
     */
    readonly unresolvedFaces: readonly number[];
    /** Represented surface mass in kg, excluding separately lumped trim. */
    readonly mass: number;
    /** Bind solver storage only when the material drives a deformation. */
    readonly potential: () => IPotential;
    /**
     * Evaluate the elastic response with zero preferred curvature.
     * Supply positions in metres per particle and transported outward
     * directions per face to detect inversions. Hinges use the principal
     * angle and require a resolved fold below half a turn.
     */
    readonly measure: (
      positions: readonly IAutoMovieVector3[],
      normals: readonly IAutoMovieVector3[],
    ) => Result<IMeasurement>;
    /** Quasistatic Kelvin-Voigt coupon under a constant load, without inertia. */
    readonly step: (step: IStep) => Result<IResponse>;
    /**
     * Small-deflection tip displacement in metres of a narrow horizontal
     * cantilever under uniform transverse acceleration in m/s².
     */
    readonly cantilever: (
      length: number,
      acceleration: number,
    ) => Result<number>;
  }

  /**
   * Bind grain, shape gradients and isotropic bending to the flat charts.
   * The quadratic curvature fit assumes small strains and resolved folds.
   * Extend interior chart curvature to free edges, with zero missing
   * jump where no interior stencil is available. Eased seams use the
   * mean bank length. Ill-conditioned stencils use averaged normals.
   * Report material, panel and face errors in that order.
   */
  export function prepare(
    topology: IAutoMovieGarmentTopology,
    pattern: IAutoMovieGarmentPattern,
    fabric: IAutoMovieGarmentFabric,
  ): Result<IPrepared> {
    return prepareGarmentFabric(topology, pattern, fabric);
  }
}
