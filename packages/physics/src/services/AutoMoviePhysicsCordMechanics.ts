import type { IAutoMovieVector3 } from "@automovie/interface";

import { catenaryCurvatureBound } from "../internal/cord-mechanics/catenaryCurvatureBound";
import { chordDeviationError } from "../internal/cord-mechanics/chordDeviationError";
import { chordPieceForDeviation } from "../internal/cord-mechanics/chordPieceForDeviation";
import { cordPieceLengthForBending } from "../internal/cord-mechanics/cordPieceLengthForBending";
import { elastogravitationalLength } from "../internal/cord-mechanics/elastogravitationalLength";
import { rectangularEquivalentRadius } from "../internal/cord-mechanics/rectangularEquivalentRadius";
import { rectangularInPlaneBending } from "../internal/cord-mechanics/rectangularInPlaneBending";

/** Catenary curvature bounds, Euler-Bernoulli bending length, and cord discretization error laws. */
export namespace AutoMoviePhysicsCordMechanics {
  /** Inputs for bounding the vertex curvature of a hanging inextensible catenary. */
  export interface ICatenaryProps {
    /** First anchor point, m. */
    readonly from: IAutoMovieVector3;

    /** Second anchor point, m. */
    readonly to: IAutoMovieVector3;

    /**
     * Total cord length between the two anchor points, m.
     *
     * @minimum 0
     */
    readonly length: number;

    /**
     * Gravity vector defining the vertical axis, m/s² (only direction is read).
     * Absent, vertical along the Y axis.
     */
    readonly gravity?: IAutoMovieVector3;
  }

  /** Inputs for the Euler-Bernoulli elastogravitational bending length `(B / (density * gravity))^(1/3)`. */
  export interface IBendingLengthProps {
    /**
     * Flexural rigidity `B`, N·m².
     *
     * @minimum 0
     */
    readonly bend: number;

    /**
     * Linear mass density `λ`, kg/m.
     *
     * @exclusiveMinimum 0
     */
    readonly density: number;

    /**
     * Gravitational acceleration magnitude `g`, m/s².
     *
     * @exclusiveMinimum 0
     */
    readonly gravity: number;
  }

  /** Inputs for choosing a cord segment length from its bending length and overall length. */
  export interface IDiscretizationProps extends IBendingLengthProps {
    /**
     * Whole cord length, m.
     *
     * @exclusiveMinimum 0
     */
    readonly whole: number;

    /**
     * Segments per elastogravitational bending length. Absent, `2`.
     *
     * @exclusiveMinimum 0
     */
    readonly piecesPerBend?: number;

    /**
     * Segment count cap for limp cords when no geometric deviation is stated.
     * Absent, `32`.
     *
     * @exclusiveMinimum 0
     */
    readonly maxPieces?: number;
  }

  /** Inputs for bounding polygonal chord-to-curve sagitta deviation. */
  export interface IChordErrorProps {
    /**
     * Maximum curve curvature `κ`, 1/m (may be `0` or `Infinity`).
     *
     * @minimum 0
     */
    readonly curvature: number;

    /**
     * Segment length `p`, m.
     *
     * @minimum 0
     */
    readonly piece: number;
  }

  /** Inputs for finding the longest segment keeping sagitta deviation at or below a bound. */
  export interface IChordPieceProps {
    /**
     * Maximum curve curvature `κ`, 1/m (may be `0` or `Infinity`).
     *
     * @minimum 0
     */
    readonly curvature: number;

    /**
     * Maximum permitted sagitta deviation `δ`, m.
     *
     * @exclusiveMinimum 0
     */
    readonly deviation: number;
  }

  /** Dimensions of a rectangular flat cord cross-section. */
  export interface IRectangularSectionProps {
    /**
     * Cross-section width along the flat side, m.
     *
     * @exclusiveMinimum 0
     */
    readonly width: number;

    /**
     * Cross-section thickness across the flat side, m.
     *
     * @exclusiveMinimum 0
     */
    readonly thickness: number;
  }

  /** Inputs for computing in-plane bending rigidity of a homogeneous rectangular cord. */
  export interface IInPlaneBendingProps extends IRectangularSectionProps {
    /**
     * Out-of-plane flexural rigidity `B` about the flat face, N·m².
     *
     * @minimum 0
     */
    readonly bend: number;
  }

  /**
   * Upper bound on the greatest curvature of a hanging inextensible catenary,
   * 1/m: `0` on a taut cord, `Infinity` where it hangs folded.
   */
  export function catenaryCurvature(props: ICatenaryProps): number {
    return catenaryCurvatureBound(props);
  }

  /**
   * Euler-Bernoulli elastogravitational bending length `(B / (λ g))^(1/3)`, m.
   */
  export function bendingLength(props: IBendingLengthProps): number {
    return elastogravitationalLength(props);
  }

  /**
   * Target segment length of an elastic cord from its elastogravitational
   * bending length and whole length, m.
   */
  export function pieceLengthForBending(props: IDiscretizationProps): number {
    return cordPieceLengthForBending(props);
  }

  /**
   * Exact circular-arc sagitta `R - √(R² - (piece / 2)²)` (where
   * `R = 1 / curvature`), bounded above by `piece / 2` when
   * `piece * curvature >= 2`, measuring how far a polygonal chord deviates from
   * a curve of maximum curvature `curvature`, m.
   */
  export function chordError(props: IChordErrorProps): number {
    return chordDeviationError(props);
  }

  /**
   * Longest exact circular-arc chord `2 √(deviation (2 / curvature - deviation))`
   * (or `2 * deviation` when `deviation * curvature >= 1`) keeping sagitta
   * deviation at or below `deviation`, m (`Infinity` when `curvature <= 0`).
   */
  export function pieceLengthForDeviation(props: IChordPieceProps): number {
    return chordPieceForDeviation(props);
  }

  /**
   * Area-equivalent circular radius `√(width * thickness / π)` of a
   * rectangular flat cord cross-section, m.
   */
  export function equivalentCircularRadius(
    props: IRectangularSectionProps,
  ): number {
    return rectangularEquivalentRadius(props);
  }

  /**
   * In-plane flexural rigidity `bend * (width / thickness)²` of a homogeneous
   * rectangular cord cross-section, N·m².
   */
  export function inPlaneBendingRigidity(props: IInPlaneBendingProps): number {
    return rectangularInPlaneBending(props);
  }
}
