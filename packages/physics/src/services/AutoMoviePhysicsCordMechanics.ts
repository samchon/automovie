import type {
  IAutoMovieStagingResult,
  IAutoMovieVector3,
  IAutoMovieWorkObserver,
} from "@automovie/interface";

import * as bendingFromMomentsModule from "../internal/cord-mechanics/bendingFromMoments";
import { catenaryCurvatureBound } from "../internal/cord-mechanics/catenaryCurvatureBound";
import { chordDeviationError } from "../internal/cord-mechanics/chordDeviationError";
import { chordPieceForDeviation } from "../internal/cord-mechanics/chordPieceForDeviation";
import { cordDensity } from "../internal/cord-mechanics/cordDensity";
import { cordPieceLengthForBending } from "../internal/cord-mechanics/cordPieceLengthForBending";
import { divideCord } from "../internal/cord-mechanics/divideCord";
import { elastogravitationalLength } from "../internal/cord-mechanics/elastogravitationalLength";
import { fitCordLength } from "../internal/cord-mechanics/fitCordLength";
import { rectangularEquivalentRadius } from "../internal/cord-mechanics/rectangularEquivalentRadius";
import { rectangularInPlaneBending } from "../internal/cord-mechanics/rectangularInPlaneBending";
import { settleCordSpan } from "../internal/cord-mechanics/settleCordSpan";

/**
 * Catenary curvature, bending length, cord discretization and the rest of a loaded span.
 *
 * Invalid measurements return no value and report each fault in input order.
 * Omitted gravity direction and sampling counts produce warnings.
 */
export namespace AutoMoviePhysicsCordMechanics {
  /** A line with two holds and free ends beyond them. All lengths are metres. */
  export interface IFitLengthProps {
    /**
     * Unstretched length including both free ends.
     *
     * @minimum 0
     */
    readonly length: number;
    /**
     * Length before the first hold.
     *
     * @minimum 0
     */
    readonly before: number;
    /**
     * Length beyond the last hold.
     *
     * @minimum 0
     */
    readonly after: number;
    /**
     * Separation of the holds at rest, along the guides where the line runs over any.
     *
     * @minimum 0
     */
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
    /** Adopted length between holds, exactly their separation where the line is taut or too short. */
    readonly free: number;
    /** Adopted length including both free ends. */
    readonly whole: number;
  }

  /** Mass distributed over an unstretched cord. */
  export interface IDensityProps {
    /**
     * Bare mass in kilograms.
     *
     * @minimum 0
     */
    readonly mass: number;
    /**
     * Additional mass in kilograms distributed for this calculation.
     *
     * @minimum 0
     */
    readonly spread: number;
    /**
     * Unstretched length in metres.
     *
     * @exclusiveMinimum 0
     */
    readonly length: number;
  }

  /** Spans to divide at the stricter of two segment lengths. */
  export interface IDivideProps {
    /**
     * A line has a leading end, one or more held spans and a trailing end in that
     * order. Its held spans get at least one segment each and two together.
     */
    readonly type: "line" | "open" | "closed";
    /**
     * Finite nonnegative span lengths in metres, in path order. A line has at least three.
     *
     * @minItems 1
     */
    readonly lengths: readonly number[];
    /**
     * Segment length for bending, metres.
     *
     * @exclusiveMinimum 0
     */
    readonly bending: number;
    /**
     * Positive segment length for deviation, metres, or infinity without a bound.
     * A list states one for each span.
     */
    readonly limit: number | readonly number[];
  }

  /** A division before any particles are allocated. */
  export interface IDivision {
    /** Number of segments along each span. */
    readonly counts: readonly number[];
    /** Number of distinct particles, counting a closed seam once. */
    readonly points: number;
  }

  /**
   * Fit a line to its holds, preserving any positive stretchable length.
   *
   * A length that differs from the separation of the holds by rounding alone is
   * that separation, so the line is taut.
   */
  export function fitLength(
    props: IFitLengthProps,
  ): IAutoMovieStagingResult<IFit> {
    return fitCordLength(props);
  }

  /** Kilograms per metre of a cord with positive rest length. */
  export function density(
    props: IDensityProps,
  ): IAutoMovieStagingResult<number> {
    return cordDensity(props);
  }

  /** Count particles for the caller to check before expanding the spans. */
  export function divide(
    props: IDivideProps,
  ): IAutoMovieStagingResult<IDivision> {
    return divideCord(props);
  }

  /** Inputs for bounding the greatest curvature of a hanging inextensible catenary between its anchors. */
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
     * Length along the curve that one segment replaces, `p`, m. The chord may
     * stand for it only where the curve turns by at most half a turn within it.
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
     * Maximum permitted sagitta deviation `δ`, m (`Infinity` permits any).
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
   * Upper bound on the greatest curvature that a hanging inextensible catenary
   * has between its anchors, 1/m: `0` on a taut cord, `Infinity` where it can
   * hang folded. Its only warning is the vertical axis assumed without `gravity`,
   * so a caller with several spans may keep the first.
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
   * Circular-arc sagitta `R - √(R² - (piece / 2)²)` (where `R = 1 / curvature`),
   * or `piece / 2` when `piece * curvature >= 2`, measuring how far a polygonal
   * chord deviates from a curve of maximum curvature `curvature`, m. Rounded up
   * within the normal binary64 range.
   */
  export function chordError(
    props: IChordErrorProps,
  ): IAutoMovieStagingResult<number> {
    return chordDeviationError(props);
  }

  /**
   * Longest circular-arc chord `2 √(deviation (2 / curvature - deviation))`
   * (or `2 * deviation` when `deviation * curvature >= 1`) keeping sagitta
   * deviation at or below `deviation`, m (`Infinity` when `curvature = 0` or
   * `deviation = Infinity`). A piece of this length along the curve keeps it
   * too. Rounded down within the normal binary64 range.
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
    return bendingFromMomentsModule.bendingFromMoments(props);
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

  /** A cord of straight pieces between two holds, and what stands on it. */
  export interface ISpanProps {
    /** The first hold, m. The cord turns freely in both holds. */
    readonly from: IAutoMovieVector3;

    /** The second hold in the same frame, m. */
    readonly to: IAutoMovieVector3;

    /**
     * Unstretched length of each piece in order from the first hold, m, each above 0.
     *
     * @minItems 2
     */
    readonly lengths: readonly number[];

    /**
     * Mass of the bare cord, kg/m.
     *
     * @exclusiveMinimum 0
     */
    readonly density: number;

    /**
     * Force per unit of strain, N. `null` cannot be stretched.
     *
     * @exclusiveMinimum 0
     */
    readonly stretch: number | null;

    /**
     * Greatest resistance to bending in the plane in which it hangs, N·m². The cord is
     * straight without a load. The places leave it out, and `strays` bounds what it changes.
     *
     * @minimum 0
     */
    readonly bend: number;

    /** Gravity in the frame of the holds, m/s². It must not be zero. */
    readonly gravity: IAutoMovieVector3;

    /** What the cord carries beside its own mass, such as planks and a walker. */
    readonly loads: readonly ISpanLoad[];
  }

  /** Something that bears on a cord by its weight alone. */
  export interface ISpanLoad {
    /**
     * Its mass, kg, or `null` where nothing states it. The cord then has no answer.
     *
     * @minimum 0
     */
    readonly mass: number | null;

    /**
     * Unstretched length of the cord from the first hold to its place, m, at most that of
     * all pieces.
     *
     * @minimum 0
     */
    readonly at: number;

    /**
     * Speed along the cord, m/s, 0 for one that stands. Whoever asks for the rest under a body
     * whose pace is not known yet states 0 and tells what the motion leaves open.
     */
    readonly speed: number;
  }

  /** A cord at rest under standing loads. */
  export interface ISettledSpan {
    /** The first hold, the end of each piece and the second hold, m. */
    readonly points: readonly IAutoMovieVector3[];

    /** Where each load lies on its piece, in the order of the loads, m. */
    readonly places: readonly IAutoMovieVector3[];

    /**
     * Greatest distance in any direction by which the stated `bend` can move a point of the cord
     * from there, m, for a cord that rests at its least energy under these loads.
     */
    readonly strays: number;
  }

  /**
   * Settle a cord between two holds under its own weight and loads at stated places.
   *
   * The answer is a rest: weights alone act, and no guide, solid or stream touches the cord.
   * A load that moves gives the state in which it stands at its place, beside an
   * `undecided` error for each, because the effect of the motion is not bounded. There is no
   * state for a load without a known mass, for a cord that does not stretch and has no
   * slack, or for one that hangs folded.
   *
   * @param work Optional observer of this rest alone, charged before each pass over the pieces. It is
   *   not kept and changes no answer. One that throws leaves no answer.
   */
  export function settleSpan(
    props: ISpanProps,
    work?: IAutoMovieWorkObserver,
  ): IAutoMovieStagingResult<ISettledSpan, ISettledSpan | null> {
    return settleCordSpan(props, work);
  }
}
