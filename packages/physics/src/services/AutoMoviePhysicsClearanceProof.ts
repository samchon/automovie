import type {
  IAutoMovieMotionInterval,
  IAutoMovieRigSolid,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IClearanceGrounds } from "../internal/clearance/IClearanceGrounds";
import { prepareClearanceGrounds } from "../internal/clearance/prepareClearanceGrounds";
import { proveClearance } from "../internal/clearance/proveClearance";
import * as proveOpeningPiecesModule from "../internal/clearance/proveOpeningPieces";
import type { AutoMoviePhysicsClearancePreparing } from "./AutoMoviePhysicsClearancePreparing";

/** Prove how near solids come to each other over a time or over a range of joints. */
export namespace AutoMoviePhysicsClearanceProof {
  /** What is asked of some solids. */
  export interface IProps extends IAsked {
    /** The solids. */
    readonly bodies: AutoMoviePhysicsClearancePreparing.IPrepared;
  }

  /** What is asked of solids that are at hand. */
  export interface IAsked {
    /** The pairs. */
    readonly pairs: readonly (IPair | IMeasured)[];

    /**
     * One range for each parameter of the pose: seconds, or radians and metres of
     * joints.
     */
    readonly domain: readonly IRange[];

    /**
     * Place all links at one point of the domain: x, y, z in metres and x, y, z, w
     * of the attitude for each link, in the world. The same point always gives the
     * same numbers.
     */
    readonly place: Place;

    /**
     * Bound the motion of all links against their parents between two points of the
     * domain, three numbers for each link: the metres of its slides, the radians of
     * its turns, and the greatest distance in metres from its origin to the point
     * about which it turns. Infinity where no bound is known. With several parameters
     * the slides and turns of a link are sums of what each parameter does alone.
     */
    readonly vary: Vary;

    /**
     * Bound how all links move against their parents between two seconds, four numbers
     * for each link: greatest speed and acceleration of its slides, metres, and of its
     * turns, radians. The second derivative of a rotation is at most its turning
     * acceleration and the square of its turning speed together. It makes a close
     * passage cheaper. Only with one parameter that is time. Absent, `vary` alone
     * counts.
     */
    readonly bend?: Bend;

    /**
     * Whether no admitted pose lies in a part of the domain, given by its least and its
     * greatest corner, such as one in which a sum of joints leaves its range. It is
     * dropped then. Absent, every point of the domain is admitted.
     */
    readonly empty?: Empty;

    /**
     * Distances that are 0 in every admitted pose, such as the two ends of a loop. One
     * counts as closed within a tenth of the slack. A part of the domain in which one of
     * them cannot come that near to 0 is dropped, and a pose is a breach only when it
     * misses its gap by that tenth more than the slack. Absent, none.
     */
    readonly closed?: readonly IMeasured[];

    /**
     * Move a point of the domain to a near one at which every distance of `closed` is
     * closed, as far as it can. Hardly any point is one by chance, so a breach that is admitted is
     * looked for by this alone. The poses that it places are not counted here. Absent, only
     * the middles of the parts are read.
     */
    readonly close?: Close;

    /**
     * Metres by which a proof may leave a pair short of its gap.
     *
     * @exclusiveMinimum 0
     */
    readonly slack: number;

    /** Width of each parameter below which the end of a breach is not refined. */
    readonly resolution: Float64Array;

    /**
     * How much is asked of the breaches of a pair. `first` and `each` only with one parameter.
     *
     * - `first`: the pair stops at its first breach.
     * - `whole`: all of its breaches, and the deepest place of them all.
     * - `each`: all of its breaches, and the deepest place of each.
     */
    readonly until: "first" | "whole" | "each";

    /**
     * Physical gap in metres for a time proof with a padded pair threshold.
     * Keep spans certified strictly below this gap separate from the rest.
     */
    readonly blockedGap?: number;

    /**
     * Keep certificates separate from unfinished spans and retain individual
     * unfinished witnesses when several pairs have different physical gaps.
     */
    readonly preserveLeaves?: boolean;

    /**
     * Greatest number of poses that are placed.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly most: number;

    /**
     * Time- or parameter-varying solids for links whose shape changes across the domain.
     *
     * Links for which `solids` returns `null` keep their static solids from `bodies`.
     * Absent, every link keeps its static solids with zero extra work.
     */
    readonly shapes?: IShapes;
  }

  /** Changing solids of links whose shape varies over the domain. */
  export interface IShapes {
    /**
     * Read the solids of a link at one point of the domain, or `null` when that link
     * keeps its static solids from `bodies`. Returning the same immutable array reference
     * for equal control values lets the proof reuse prepared shapes without rebuilding.
     */
    readonly solids: (
      link: number,
      at: Float64Array,
    ) => readonly IAutoMovieRigSolid[] | null;

    /**
     * Upper bound in metres on the total surface travel of a link's solids in the link's
     * own frame across the entire span `[from, to]` (or across the entire parameter box
     * `[from, to]` when several parameters vary), such that between any two points in the
     * span or box every surface point moves by at most this distance—and over one parameter,
     * the sum of surface travel from `from` to any interior `t` and from `t` to `to` does not
     * exceed this bound. Endpoint differences alone do not bound an intermediate bulge or
     * reversal. Returns `0` for links whose shape is constant throughout `[from, to]`, or
     * `Infinity` when no bound exists.
     */
    readonly change: (
      link: number,
      from: Float64Array,
      to: Float64Array,
    ) => number;
  }

  /** Write the places of all links at one point of the domain. */
  export type Place = (at: Float64Array, out: Float64Array) => void;

  /** Write a bound of the motion of all links between two points of the domain. */
  export type Vary = (
    from: Float64Array,
    to: Float64Array,
    out: Float64Array,
  ) => void;

  /** Write a bound of the rates of all links between two seconds. */
  export type Bend = (from: number, to: number, out: Float64Array) => void;

  /** Tell whether a part of the domain holds no admitted pose. */
  export type Empty = (from: Float64Array, to: Float64Array) => boolean;

  /** Give a near point of the domain at which no closed distance is above `open` metres. */
  export type Close = (at: Float64Array, open: number) => Float64Array;

  /** Read a distance in metres from the places of all links. */
  export type Read = (places: Float64Array) => number;

  /** The least and the greatest value of a parameter. */
  export interface IRange {
    /** Least value. */
    readonly from: number;

    /** Greatest value. */
    readonly to: number;
  }

  /** What two links keep to each other. */
  export interface IPair {
    /** `inside`: the solids of `a` stay inside those of `b`. */
    readonly type: "apart" | "inside";

    /** Number of one link. */
    readonly a: number;

    /** Number of the other link. */
    readonly b: number;

    /** Metres. A negative number admits that depth. */
    readonly gap: number;
  }

  /** Two links whose distance is worked out by a function of their places. */
  export interface IMeasured {
    /** The variant. */
    readonly type: "measured";

    /** Number of one link. */
    readonly a: number;

    /** Number of the other link. */
    readonly b: number;

    /** Metres. A negative number admits that depth. */
    readonly gap: number;

    /** A ball in the frame of `a` that holds every point which is read. */
    readonly ballA: IBall;

    /** The same in the frame of `b`. */
    readonly ballB: IBall;

    /**
     * Metres between them, from the places of all links as `place` writes them. It
     * changes by no more than the points of both balls move.
     */
    readonly read: Read;

    /**
     * Whether `read` is invariant under every common rigid transformation applied to both
     * links (`read(T A, T B) === read(A, B)`), allowing common-ancestor motion cancellation.
     * Absent, common motion is not cancelled.
     */
    readonly relative?: true;
  }

  /** A ball in the frame of a link. */
  export interface IBall {
    /** Its centre, metres. */
    readonly centre: IAutoMovieVector3;

    /**
     * Its radius, metres.
     *
     * @minimum 0
     */
    readonly radius: number;
  }

  /** What is known of one pair. */
  export interface IAnswer {
    /** Number of the pair. */
    readonly pair: number;

    /**
     * - `clear`: proven to keep its gap less the slack everywhere.
     * - `below`: a pose was found that misses it.
     * - `undecided`: the poses were used up before either was known, or no pose of the
     *   domain was admitted.
     * - `untested`: no bound of the motion or no distance of these solids exists.
     */
    readonly type: "clear" | "below" | "undecided" | "untested";

    /** Proven least distance over the domain, metres. Negative infinity if unknown. */
    readonly least: number;

    /**
     * Everything that was not proven, in rising order. Empty when clear, and when no
     * pose of the domain was admitted.
     */
    readonly spans: readonly ISpan[];

    /**
     * Why it was not tested or not decided. When it is `clear`, whether that may speak of no
     * pose at all: no admitted one was found, and none is ruled out as finely as
     * `resolution` tells. Else `null`.
     */
    readonly reason: string | null;
  }

  /** A part of the domain in which the gap is not proven. */
  export interface ISpan {
    /** Every admitted pose in this span lies strictly below the proof threshold. */
    readonly below?: boolean;

    /** Upper bound in metres throughout a certified span, before rounding the requested gap. */
    readonly ceiling?: number;

    /** Every admitted clearance is strictly smaller than the rounded ceiling. */
    readonly ceilingExclusive?: true;

    /** The least corner of it. */
    readonly from: Float64Array;

    /** The greatest corner of it. */
    readonly to: Float64Array;

    /** Proven least distance over this part, metres. Negative infinity if unknown. */
    readonly least: number;

    /** Why this part stayed unproved: unavailable motion bound, finite refinement, or pose budget. */
    readonly cause?: "unsupported" | "unresolved" | "budget";

    /**
     * The deepest breach that was read, or `null` when none was found. As far as the poses last
     * and the solids tell, the deepest one there is lies within the slack of it: over the whole
     * domain for `whole`, and in every part of one parameter for `each`.
     */
    readonly worst: IWorst | null;

    /**
     * The breach that the pose at the least and at the greatest corner itself is, or `null` when
     * that pose keeps the gap. A breach goes on over a cut of the domain only where both sides
     * of the cut are one. With several parameters the corners are not read, and both are `null`.
     */
    readonly missed: { readonly from: IWorst | null; readonly to: IWorst | null };
  }

  /** One pose that misses the gap. */
  export interface IWorst {
    /** The point of the domain. */
    readonly at: Float64Array;

    /** Metres, negative for a depth. */
    readonly distance: number;

    /** Upper bound on clearance at this pose, including rounding, in metres. */
    readonly gapUpperBound: number;

    /** True when the exact projection is strictly below this rounded upper bound. */
    readonly gapUpperBoundExclusive?: true;

    /** Nearest point of `a`, or its deepest one, in the world. */
    readonly pointA: IAutoMovieVector3;

    /** The same of `b`. */
    readonly pointB: IAutoMovieVector3;

    /** Unit direction from `a` to `b` in which they part soonest. */
    readonly normal: IAutoMovieVector3;
  }

  /**
   * Prove the gap of each pair, or say where it is missed or not known.
   *
   * Two surfaces come no nearer to each other than the motion of their points
   * allows. So the distances at two poses and a bound of the motion between them
   * prove every pose in between. Where that is not enough, it halves. A thing that
   * is thinner than any step between two pictures is therefore not passed through,
   * and nothing is called clear because it was only looked at.
   *
   * The motion is taken from the last link that carries both, so two parts of one
   * body that moves as a whole cost nothing. One rule serves a film, where the
   * parameter is time, and a mechanism, where the parameters are its joints.
   *
   * How deep a solid lies in a surface of triangles at most is read from the way that
   * leads it out. Where a shorter way exists than the one its deepest corner tells, or
   * where a ground leaves its triangles by more than the slack, a gap that admits just
   * this depth may end undecided.
   *
   * Where distances have to be 0, a part is divided for whatever tells sooner, the pair or
   * such a distance. Where no pose at all is admitted, no pair is called clear. Where that
   * stays open as finely as `resolution` tells, a clear pair says so in its `reason`.
   *
   * It moves nothing. Answers stand in the order of the pairs. The cost grows with
   * the pairs that are near each other and with the logarithm of the slack, and
   * not with the length of time in which they are far apart.
   */
  export function prove(
    props: IProps,
  ): IAutoMovieStagingResult<readonly IAnswer[], readonly IAnswer[]> {
    return proveClearance(prepareClearanceGrounds()(props.bodies), props);
  }

  /**
   * Take one set of links after another for several proofs, each of which answers as `prove` does.
   *
   * What a proof reads of the solids of a link is made once for each slack. Another set whose links
   * have the same lists of solids takes it over, whatever carries them there. All proofs over one set
   * share their buffers. The solids stay as they are for as long as the proofs are asked.
   */
  export function prepare(): (
    bodies: AutoMoviePhysicsClearancePreparing.IPrepared,
  ) => Prove {
    const groundsOf: ReturnType<typeof prepareClearanceGrounds> = prepareClearanceGrounds();
    return (bodies) => {
      const grounds: IClearanceGrounds = groundsOf(bodies);
      let active = false;
      return (asked) => {
        // A pose reader can ask another question while the outer walk holds
        // its buffers. Share the prepared shapes and keep those walks apart.
        if (active) return proveClearance(groundsOf(bodies), asked);
        active = true;
        try {
          return proveClearance(grounds, asked);
        } finally {
          active = false;
        }
      };
    };
  }

  /** Prove over the solids that were taken. */
  export type Prove = (
    asked: IAsked,
  ) => IAutoMovieStagingResult<readonly IAnswer[], readonly IAnswer[]>;

  /** Reason an opening clearance span remained undecided. */
  export type OpeningUndecidedReason = "unsupported" | "budget" | "unresolved";

  /** Inputs for ordered continuous opening clearance pieces over one time interval (#8813). */
  export interface IOpeningPiecesProps {
    /** Prepared clearance proof over the opening and traveler solids. */
    readonly ask: Prove;

    /** Link pairs `(a, b)` checked against `gap`. */
    readonly pairs: readonly Pick<IPair, "a" | "b">[];

    /** Half-open time domain `{ from, to }` in seconds. */
    readonly domain: IRange;

    /** Required clearance in metres (`>= 0`). */
    readonly gap: number;

    /** Falling slacks in metres for coarse-to-fine refinement (e.g. `[1e-3, 1e-5]`). */
    readonly slacks: readonly number[];

    /** Time resolution in seconds below which breach endpoints are not refined. */
    readonly resolution: number;

    /** Link placement callback. */
    readonly place: Place;

    /** Motion variation bound callback. */
    readonly vary: Vary;

    /** Optional acceleration/rate bound callback. */
    readonly bend?: Bend;

    /** Optional time-varying solids callback. */
    readonly shapes?: IShapes;

    /**
     * Optional pose budget per refined interval; defaults to `4 * ceil(span / resolution) + 1024`.
     */
    readonly most?: (interval: IAutoMovieMotionInterval) => number;
  }

  /** One proven continuous breach span inside the opening domain. */
  export interface IOpeningBlockedPiece extends IAutoMovieMotionInterval {
    /** Index of the breaching pair in `props.pairs`. */
    readonly pair: number;

    /** Deepest witness strictly below the gap, including an exclusive upper bound equal to it. */
    readonly worst: IWorst;

    /** Upper bound on clearance at the witness, in metres. */
    readonly gapUpperBound: number;
  }

  /** One undecided continuous clearance bracket inside the opening domain. */
  export interface IOpeningUndecidedPiece extends IAutoMovieMotionInterval {
    /** Index of the undecided pair in `props.pairs`. */
    readonly pair: number;

    /** Why this span remained undecided. */
    readonly reason: OpeningUndecidedReason;
  }

  /** Ordered continuous opening clearance pieces before crossing-verdict reduction (#8813). */
  export interface IOpeningPieces {
    /** Admitted point witnesses, start equal to end, excluding the domain's right endpoint. */
    readonly points?: readonly IOpeningBlockedPiece[];

    /**
     * Proven least clearance in metres across all proven-clear spans. `Infinity` if there is
     * none, and `-Infinity` where the request, a slack or a budget was refused. It says
     * nothing of `undecided` spans.
     */
    readonly minimumLowerBound: number;

    /** Proven continuous breach spans ordered by `(start, end, pair)`. */
    readonly blocked: readonly IOpeningBlockedPiece[];

    /** Unresolved continuous brackets ordered by `(start, end, pair)`. */
    readonly undecided: readonly IOpeningUndecidedPiece[];
  }

  /**
   * Prove ordered continuous opening clearance pieces over a 1D time domain before
   * crossing-duration filtering or three-valued verdict reduction (#8813).
   */
  export function proveOpeningPieces(props: IOpeningPiecesProps): IOpeningPieces {
    return proveOpeningPiecesModule.proveOpeningPieces(props);
  }
}
