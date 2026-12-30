import type {
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { bendingFromMoments as transferBending } from "../internal/cord-mechanics/bendingFromMoments";
import { catenaryCurvatureBound } from "../internal/cord-mechanics/catenaryCurvatureBound";
import { chordDeviationError } from "../internal/cord-mechanics/chordDeviationError";
import { chordPieceForDeviation } from "../internal/cord-mechanics/chordPieceForDeviation";
import { cordPieceLengthForBending } from "../internal/cord-mechanics/cordPieceLengthForBending";
import { divideCord } from "../internal/cord-mechanics/divideCord";
import { elastogravitationalLength } from "../internal/cord-mechanics/elastogravitationalLength";
import { fitCordLength } from "../internal/cord-mechanics/fitCordLength";
import { rectangularEquivalentRadius } from "../internal/cord-mechanics/rectangularEquivalentRadius";
import { rectangularInPlaneBending } from "../internal/cord-mechanics/rectangularInPlaneBending";

/**
 * Catenary curvature, bending length and cord discretization.
 *
 * Invalid measurements return no value and report each fault in input order.
 * Omitted gravity direction and sampling counts produce warnings.
 */
export namespace AutoMoviePhysicsCordMechanics {
  /** A line with two holds and free ends beyond them. All lengths are metres. */
  export interface IFitLengthProps {
    /** Unstretched length including both free ends. */
    readonly length: number;
    /** Length before the first hold. */
    readonly before: number;
    /** Length beyond the last hold. */
    readonly after: number;
    /** Separation of the holds at rest. */
    readonly apart: number;
    /** Whether the line can stretch between the holds. */
    readonly stretchable: boolean;
  }

  /** Lengths in metres, retaining the original shortfall for the caller's finding. */
  export interface IFit {
    /** Whether the holds require a replacement length. */
    readonly short: boolean;
    /** Original length between holds. */
    readonly left: number;
    /** Adopted length between holds. */
    readonly free: number;
    /** Adopted length including both free ends. */
    readonly whole: number;
  }

  /** Mass distributed over an unstretched cord. */
  export interface IDensityProps {
    /** Bare mass in kilograms. */
    readonly mass: number;
    /** Additional mass in kilograms distributed for this calculation. */
    readonly spread: number;
    /** Unstretched length in metres. */
    readonly length: number;
  }

  /** Spans to divide at the stricter of two segment lengths. */
  export interface IDivideProps {
    /** A line has a leading end, a held span and a trailing end in that order. */
    readonly type: "line" | "open" | "closed";
    /** Span lengths in metres, in path order. */
    readonly lengths: readonly number[];
    /** Segment length for bending, metres. */
    readonly bending: number;
    /** Segment length for deviation, metres, or infinity without a bound. */
    readonly limit: number;
  }

  /** A division before any particles are allocated. */
  export interface IDivision {
    /** Number of segments along each span. */
    readonly counts: readonly number[];
    /** Number of distinct particles, counting a closed seam once. */
    readonly points: number;
  }

  /** Fit an admitted line to its holds, preserving any positive stretchable length. */
  export function fitLength(props: IFitLengthProps): IFit {
    return fitCordLength(props);
  }

  /** Kilograms per metre of a cord with positive rest length. */
  export function density({ mass, spread, length }: IDensityProps): number {
    if (
      !(mass >= 0) || mass === Infinity ||
      !(spread >= 0) || spread === Infinity ||
      !(length > 0) || length === Infinity
    )
      throw new RangeError("Cord mass and spread must be finite nonnegative numbers and length must be finite and positive.");
    const value: number = (mass + spread) / length;
    if (!(value < Infinity))
      throw new RangeError("Cord linear mass density overflows binary64.");
    return value;
  }

  /** Count particles for the caller to check before expanding the spans. */
  export function divide(props: IDivideProps): IDivision {
    return divideCord(props);
  }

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
     * A stated vector must be nonzero. Without one, the Y axis is vertical.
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

  /** Principal-axis bending rigidity and the ratio of the section's second moments of area. */
  export interface IMomentBendingProps {
    /**
     * Flexural rigidity about the measured principal axis, N·m².
     *
     * @minimum 0
     */
    readonly bend: number;

    /**
     * Moment about the requested axis divided by that about the measured axis.
     *
     * @exclusiveMinimum 0
     */
    readonly ratio: number;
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
  export function catenaryCurvature(
    props: ICatenaryProps,
  ): IAutoMovieStagingResult<number> {
    return catenaryCurvatureBound(props);
  }

  /**
   * Euler-Bernoulli elastogravitational bending length `(B / (λ g))^(1/3)`, m.
   */
  export function bendingLength(
    props: IBendingLengthProps,
  ): IAutoMovieStagingResult<number> {
    return elastogravitationalLength(props);
  }

  /**
   * Target segment length of an elastic cord from its elastogravitational
   * bending length and whole length, m.
   */
  export function pieceLengthForBending(
    props: IDiscretizationProps,
  ): IAutoMovieStagingResult<number> {
    return cordPieceLengthForBending(props);
  }

  /**
   * Exact circular-arc sagitta `R - √(R² - (piece / 2)²)` (where
   * `R = 1 / curvature`), bounded above by `piece / 2` when
   * `piece * curvature >= 2`, measuring how far a polygonal chord deviates from
   * a curve of maximum curvature `curvature`, m.
   */
  export function chordError(
    props: IChordErrorProps,
  ): IAutoMovieStagingResult<number> {
    return chordDeviationError(props);
  }

  /**
   * Longest exact circular-arc chord `2 √(deviation (2 / curvature - deviation))`
   * (or `2 * deviation` when `deviation * curvature >= 1`) keeping sagitta
   * deviation at or below `deviation`, m (`Infinity` when `curvature = 0`).
   */
  export function pieceLengthForDeviation(
    props: IChordPieceProps,
  ): IAutoMovieStagingResult<number> {
    return chordPieceForDeviation(props);
  }

  /**
   * Area-equivalent circular radius `√(width * thickness / π)` of a
   * rectangular flat cord cross-section, m.
   */
  export function equivalentCircularRadius(
    props: IRectangularSectionProps,
  ): IAutoMovieStagingResult<number> {
    return rectangularEquivalentRadius(props);
  }

  /** Flexural rigidity about another principal axis of a homogeneous section, N·m². */
  export function bendingFromMoments(
    props: IMomentBendingProps,
  ): IAutoMovieStagingResult<number> {
    return transferBending(props);
  }

  /**
   * In-plane flexural rigidity `bend * (width / thickness)²` of a homogeneous
   * rectangular cord cross-section, N·m².
   */
  export function inPlaneBendingRigidity(
    props: IInPlaneBendingProps,
  ): IAutoMovieStagingResult<number> {
    return rectangularInPlaneBending(props);
  }
}
