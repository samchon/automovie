import type {
  IAutoMovieMotionInterval,
  IAutoMovieRigSolid,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IClearanceGrounds } from "../internal/clearance/IClearanceGrounds";
import { prepareClearanceGrounds } from "../internal/clearance/prepareClearanceGrounds";
import { proveClearance } from "../internal/clearance/proveClearance";
import { proveOpeningPieces as runOpeningPieces } from "../internal/clearance/proveOpeningPieces";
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
     *
     * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
     *
     * Owned by `@automovie/physics` (`src/services/AutoMoviePhysicsClearanceProof.ts:125-128`, consumed by `src/internal/clearance/prepareChangingShapes.ts`). Caller-supplied callback contract for time- or parameter-varying link solids with no subject knowledge, reaction coupling, `node:` or `three` imports. Implementation revision `5211413ce70` had 0 Physics failures in `unit (engine)` run `52459461403` job `162284694691` (at `98ac3431c2c5`), but that lane was red (3 Kinematics failures) so no full green engine CI pass verifies it.
     *
     * - satisfied: false
     *
     * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
     *
     * Checked against `src/services/AutoMoviePhysicsClearanceProof.ts:125-128` and `src/internal/clearance/proveClearance.ts:289-292`:
     * - Demand, early exits | used | Returning `null` lets the link retain its static solids from `bodies` with no dynamic shape rebuild.
     * - Staging, reuse, shared results and proofs | used | Returning the same immutable `readonly IAutoMovieRigSolid[]` reference for equal control values enables identity-based reuse inside `prepareChangingShapes`.
     * - Pruning | unresolved | Supplying any `shapes` callback sets `cancels = false` globally for every solid pair in `proveClearance.ts:289-292`, disabling common-ancestor motion cancellation even for pairs whose links return `null` (static solids with no terrain); owner `@automovie/physics`, evaluate per-pair or lazily when a link yields dynamic terrain.
     * - Independent groups, cancellation, backpressure, declared motion, closed forms, solving, simulation, packing, symmetry, repetition, shared topology, selective detail, active traversal, flat expressions, copy avoidance, stable order, algebra, shared factors, recurrences, analytic derivatives, feasible ranges, bounded search, root isolation, linear programming, block solves, stopping at tolerance, direct extrema, adaptive subdivision, interpolation, polynomial and rational fits, least squares, minimax, fitted bounds, discontinuities, exact fallback, final error check once, instancing, GPU costs | inapplicable | Interface callback signature invoked by `proveClearance`; solver work is audited on `prove` and `prepare`.
     * - Count | unresolved | `AutoMoviePhysicsClearanceProof.test.ts` has no public work-count guard proving zero `solids()` rebuilds on repeated identical array references or measuring pose inflation when `shapes` disables common-ancestor cancellation on static pairs; owner `@automovie/physics`, add public `shapes` reuse and cancellation controls.
     *
     * - satisfied: false
     *
     * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
     *
     * Request-scoped callback passed via `IAsked.shapes` with no global cache or `WeakMap`. Prepared dynamic shapes are retained only within the active `proveClearance` walk via `prepareChangingShapes`. Unsatisfied because supplying `shapes` disables common-ancestor cancellation on unaffected static pairs (`proveClearance.ts:289-292`), public `shapes` reuse controls are absent in `AutoMoviePhysicsClearanceProof.test.ts`, and implementation revision `5211413ce70` has no full green `unit (engine)` CI pass.
     *
     * - satisfied: false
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
     *
     * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
     *
     * Owned by `@automovie/physics` (`src/services/AutoMoviePhysicsClearanceProof.ts:140-144`, consumed by `src/internal/clearance/prepareChangingShapes.ts` and `proveOverTime.ts:127-137`). Caller-supplied monotone surface-travel bound contract over `[from, to]` with no subject knowledge, reaction coupling, `node:` or `three` imports. Implementation revision `5211413ce70` had 0 Physics failures in `unit (engine)` run `52459461403` job `162284694691` (at `98ac3431c2c5`), but that lane was red (3 Kinematics failures) so no full green engine CI pass verifies it.
     *
     * - satisfied: false
     *
     * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
     *
     * Checked against `src/services/AutoMoviePhysicsClearanceProof.ts:140-144`, `proveClearance.ts:289-292` and `proveOverTime.ts:127-137,178-190`:
     * - Demand, early exits, pruning | used | Returning `0` allows `proveOverTime.ts:178-190` to treat constant-shape spans as static (`!shapes.isDynamic(...)`) and prune without dynamic shape reads; returning `Infinity` keeps the pair undecided/untested safely.
     * - Independent groups, staging, shared results and proofs, cancellation, backpressure, declared motion, closed forms, solving, simulation, packing, symmetry, repetition, shared topology, selective detail, active traversal, flat expressions, copy avoidance, stable order, algebra, shared factors, recurrences, analytic derivatives, feasible ranges, bounded search, root isolation, linear programming, block solves, stopping at tolerance, direct extrema, adaptive subdivision, interpolation, polynomial and rational fits, least squares, minimax, fitted bounds, discontinuities, exact fallback, final error check once, reuse, instancing, GPU costs | inapplicable | Interface callback signature supplying caller deformation travel bounds to `proveClearance`.
     * - Count | unresolved | `AutoMoviePhysicsClearanceProof.test.ts` has no public work-count guard proving that `change() === 0` avoids dynamic `solids()` queries vs nonzero `change()` control; owner `@automovie/physics`, add public `shapes.change` pruning control.
     *
     * - satisfied: false
     *
     * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
     *
     * Request-scoped callback contract evaluated only while `proveClearance` walks active spans; no global cache or `WeakMap`. Unsatisfied because no public work-count test guards `change() === 0` skip behavior and implementation revision `5211413ce70` has no full green `unit (engine)` CI pass.
     *
     * - satisfied: false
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
    /** The least corner of it. */
    readonly from: Float64Array;

    /** The greatest corner of it. */
    readonly to: Float64Array;

    /** Proven least distance over this part, metres. Negative infinity if unknown. */
    readonly least: number;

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
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * Owned by `@automovie/physics` (`src/internal/clearance/proveClearance.ts:44-354`, `proveOverTime.ts`, `proveOverBox.ts`). Certifies continuous clearance over caller-supplied 1D time or multi-parameter joint domains strictly from caller `bodies`, `pairs`, `place`, `vary`, optional `bend`/`empty`/`closed`/`close`/`shapes`, `slack`, `resolution` and `most`, with no subject knowledge, reaction coupling, `node:` or `three` imports. Reports bad link indices, nonpositive `slack`/`resolution`, reversed domains and multi-parameter `until`/`bend` conflicts while returning usable answers (`AutoMoviePhysicsClearanceProof.test.ts:453-539`). Implementation revision `5211413ce70` had 0 Physics failures in `unit (engine)` run `52459461403` job `162284694691` (at `98ac3431c2c5`), but that lane was red (3 Kinematics failures) so no full green engine CI pass verifies it.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Checked against `proveClearance.ts:44-354`, `proveOverTime.ts:49-235`, `prepareClearanceGrounds.ts`, and `AutoMoviePhysicsClearanceProof.test.ts`:
   * - Demand, early exits | used | Defers bound/rate allocations when `most < 1` (`proveOverTime.ts:53-67`), skips `end` read on static invariant-clear pairs (`lines 178-190`), drops `empty` boxes (`AutoMoviePhysicsClearanceProof.test.ts:397-402`), stops at first breach for `until: "first"` (`lines 601-618`), and caches static-chain `turnsInItself` across the root domain (`proveOverTime.ts:76-119`).
   * - Staging | unresolved | One-shot `prove()` calls `prepareClearanceGrounds()(props.bodies)` (`AutoMoviePhysicsClearanceProof.ts:344`), building nested `shapes`/`parts` `Map`s and recomputing `workspace()` even for a single proof; callers running multiple proofs must use `prepare()`. Also `buildPair` allocates `new Float64Array(8)` per pair (`proveClearance.ts:276`); owner `@automovie/physics`, streamline one-shot grounds/workspace setup and pair ball packing.
   * - Independent groups, cancellation, backpressure, declared motion, simulation, repetition, shared topology, selective detail, linear programming, block solves, interpolation, polynomial and rational fits, least squares, minimax, instancing, GPU costs | inapplicable | Deterministic continuous interval branch-and-bound clearance prover over caller pose callbacks with no time-stepped simulation or surrogate fitting.
   * - Shared results and proofs | used | Shares endpoint pose readings across sibling halves and shares `(part, common)` travel/acceleration slots (`preparePartBounds`, `proveOverTime.ts:124-150`).
   * - Closed forms, solving | used | Uses closed-form motion travel `L`, second-order bend `h^2 K / 8`, swept-box separation and axial-symmetry exclusion before narrowphase convex/surface solves (`AutoMoviePhysicsClearanceProof.test.ts:126-345`).
   * - Packing, flat expressions, stable order | used | Packs link poses in `Float64Array(7*L)` and motion bounds in `Float64Array(3*L)`, returning answers in declared pair order (`AutoMoviePhysicsClearanceProof.test.ts:278-291`).
   * - Symmetry | used | Cancels spin around a link's symmetry axis (`turnsInItself`), verified equal poses to rest vs unaligned control (`AutoMoviePhysicsClearanceProof.test.ts:311-334`).
   * - Pruning, active traversal | unresolved | Cancels common-ancestor motion (`walkToCommonLink`, verified equal poses under large carrier travel in `AutoMoviePhysicsClearanceProof.test.ts:135-139`), prunes with `bend` speeds (`lines 222-254`), and sweeps disjoint boxes (`lines 256-273`), but sets `cancels = false` for every solid pair whenever `props.shapes !== undefined` (`proveClearance.ts:289-292`) even for pairs with static solids; owner `@automovie/physics`, keep common-ancestor cancellation for pairs unaffected by dynamic terrain.
   * - Copy avoidance | unresolved | Allocates `new Float64Array(8)` per pair (`proveClearance.ts:276`), per-span `pairs.filter(...)` and `{ ...span, pairs: kept }` copies in `walkOver` (`proveOverTime.ts:224-230`), and nested `Map`s in `domainTurnsCache`; owner `@automovie/physics`, avoid per-span array/map churn.
   * - Algebra, shared factors, analytic derivatives, feasible ranges, bounded search, root isolation, stopping at tolerance, direct extrema, adaptive subdivision, fitted bounds, discontinuities, exact fallback, final error check once | used | Outward-rounded binary64 travel and bend bounds, adaptive halving only on undecided spans down to `resolution`/`slack` (bounded by `most`), loop closure within `0.1 * slack`, exact endpoint/cut witness preservation and unit-rescaling invariance (`AutoMoviePhysicsClearanceProof.test.ts:141-598,795-830`).
   * - Reuse | used | Shares caller-prepared `bodies` directly with no global cache.
   * - Count | unresolved | `AutoMoviePhysicsClearanceProof.test.ts` verifies pose counts for common-carrier cancellation (`lines 135-139`), unit rescaling (`lines 141-150`), `bend` speedup (`lines 222-254`), axial symmetry vs unaligned control (`lines 311-334`), multi-hinge slack scaling (`lines 364-395`) and `most = 1,2,3` (`lines 515-558`), but has no N vs 2N pair-count scaling or allocation guard, and `proveOverBox` / `shapes` work-count controls are incomplete; owner `@automovie/physics`, add N vs 2N pair/allocation guards and `shapes` cancellation control.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Reuses caller-prepared `bodies` (`balls`, `trees`, `cores`) with a fresh request-local `prepareClearanceGrounds()` discarded when `prove()` returns; no global cache or `WeakMap`. Unsatisfied because one-shot `prove()` still allocates memoization maps via `prepareClearanceGrounds()`, `props.shapes` disables common-ancestor cancellation for static pairs (`proveClearance.ts:289-292`), N vs 2N allocation guards are missing, and implementation revision `5211413ce70` has no full green `unit (engine)` CI pass.
   *
   * - satisfied: false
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
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * Owned by `@automovie/physics` (`src/services/AutoMoviePhysicsClearanceProof.ts:354-370`, `src/internal/clearance/prepareClearanceGrounds.ts:18-74`). Returns a request-scoped proof factory reusing prepared per-link solid parts across slacks and bodies with identical solid lists, isolating re-entrant calls (`if (active)`) with no subject knowledge, reaction coupling, `node:` or `three` imports. Implementation revision `5211413ce70` had 0 Physics failures in `unit (engine)` run `52459461403` job `162284694691` (at `98ac3431c2c5`), but that lane was red (3 Kinematics failures) so no full green engine CI pass verifies it.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Checked against `AutoMoviePhysicsClearanceProof.ts:354-370`, `prepareClearanceGrounds.ts:18-74`, and `AutoMoviePhysicsClearanceProof.test.ts`:
   * - Demand, early exits | used | Builds `partOf(link, slack)` and `still` buffer lazily on first proof demand rather than eagerly for unused links (`prepareClearanceGrounds.ts:33-59`).
   * - Staging, shared results and proofs | used | Shares `prepareClearancePart` results by `(slack, solids)` identity across body sets and reuses one `IClearanceWorkspace` across sequential proofs on the same body set.
   * - Independent groups, cancellation, backpressure, declared motion, closed forms, solving, simulation, packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, stable order, algebra, shared factors, recurrences, analytic derivatives, feasible ranges, bounded search, root isolation, linear programming, block solves, stopping at tolerance, direct extrema, adaptive subdivision, interpolation, polynomial and rational fits, least squares, minimax, fitted bounds, discontinuities, exact fallback, final error check once, instancing, GPU costs | inapplicable | Request-scoped factory caching `IClearanceGrounds` and delegating actual proof execution to `proveClearance`.
   * - Copy avoidance | unresolved | Adding any new `(link, slack)` entry sets `work = null` (`prepareClearanceGrounds.ts:57`), and the next `workspace()` call rebuilds `IClearanceWorkspace` from scratch by flattening ALL slacks and ALL links via `[...parts.values()].flatMap(...)` (`lines 62-68`), even when existing workspace capacity already covers the new link; owner `@automovie/physics`, grow or keep workspace when capacity suffices without quadratic cross-slack flattening.
   * - Reuse | unresolved | `shapes` (`Map<number, Map<readonly IAutoMovieRigSolid[], IShape>>`) and `parts` (`Map<number, Map<number, IClearancePart>>`) have no capacity bound or eviction across varying slacks or solid lists (`prepareClearanceGrounds.ts:20-23`), risking unbounded retention over long requests; also re-entrant `if (active)` creates a fresh `groundsOf(bodies)` which allocates new `parents` and `still` arrays every nested call (`AutoMoviePhysicsClearanceProof.ts:363`); owner `@automovie/physics`, bound retention and test re-entrancy isolation.
   * - Count | unresolved | `AutoMoviePhysicsClearanceProof.test.ts` has zero tests targeting `AutoMoviePhysicsClearanceProof.prepare()` directly (no work-count guard proving zero `prepareClearancePart` rebuilds across repeated proofs vs one-shot `prove()`, no re-entrancy test, and no retention-bound test); owner `@automovie/physics`, add public `prepare()` reuse, re-entrancy and retention controls.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Holds request-scoped `shapes` and `parts` maps and `IClearanceWorkspace` inside the returned closures with no global cache or `WeakMap`, released when the caller drops the closures; re-entrant calls isolate buffers via `active` guard (`AutoMoviePhysicsClearanceProof.ts:360-369`). Unsatisfied because `shapes`/`parts` lack capacity bounds, `workspace()` rebuilds across all accumulated slacks on every new entry (`prepareClearanceGrounds.ts:57-68`), no public unit test verifies `prepare()` reuse or re-entrancy, and implementation revision `5211413ce70` has no full green `unit (engine)` CI pass.
   *
   * - satisfied: false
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
     *
     * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
     *
     * Owned by `@automovie/physics` (`src/services/AutoMoviePhysicsClearanceProof.ts:416`, consumed by `src/internal/clearance/proveOpeningPieces.ts:75-77`). Caller-supplied pose-budget callback per refined opening interval with no subject knowledge, reaction coupling, `node:` or `three` imports (`proveOpeningPieces.test.ts:124-140`). Implementation revision `5211413ce70` had 0 Physics failures in `unit (engine)` run `52459461403` job `162284694691` (at `98ac3431c2c5`), but that lane was red (3 Kinematics failures) so no full green engine CI pass verifies it.
     *
     * - satisfied: false
     *
     * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
     *
     * Checked against `src/internal/clearance/proveOpeningPieces.ts:75-96` and `proveOpeningPieces.test.ts:124-140`:
     * - Demand, bounded search, stopping at tolerance | used | Caps `ask()` poses on each refined interval and flags exhaustion as `reason: "budget"` rather than falsely reporting clear (`proveOpeningPieces.test.ts:124-140`).
     * - Independent groups, early exits, staging, shared results and proofs, cancellation, backpressure, declared motion, closed forms, solving, simulation, packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, copy avoidance, stable order, algebra, shared factors, recurrences, analytic derivatives, feasible ranges, root isolation, linear programming, block solves, direct extrema, adaptive subdivision, interpolation, polynomial and rational fits, least squares, minimax, fitted bounds, discontinuities, exact fallback, final error check once, reuse, instancing, GPU costs | inapplicable | Optional caller callback interface property returning an integer pose limit for one interval.
     * - Count | unresolved | `proveOpeningPieces.test.ts:124-140` checks `most: () => 2` yields `reason: "budget"`, but does not assert actual `place` call count `<= 2` or test default budget scaling across interval widths; owner `@automovie/physics`, assert exact pose-count cap on custom and default `most`.
     *
     * - satisfied: false
     *
     * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
     *
     * Stateless caller callback invoked per active interval during `proveOpeningPieces`; no state retained and no global cache or `WeakMap`. Unsatisfied because pose-count enforcement is not asserted in `proveOpeningPieces.test.ts` and implementation revision `5211413ce70` has no full green `unit (engine)` CI pass.
     *
     * - satisfied: false
     */
    readonly most?: (interval: IAutoMovieMotionInterval) => number;
  }

  /** One proven continuous breach span inside the opening domain. */
  export interface IOpeningBlockedPiece extends IAutoMovieMotionInterval {
    /** Index of the breaching pair in `props.pairs`. */
    readonly pair: number;

    /** Deepest witnessed breach on this span (`worst.distance < gap`). */
    readonly worst: IWorst;

    /** Upper bound on clearance at the witness (`worst.distance`), in metres. */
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
    /** Proven least clearance in metres across all proven-clear spans (`Infinity` if none). */
    readonly minimumLowerBound: number;

    /** Proven continuous breach spans ordered by `(start, end, pair)`. */
    readonly blocked: readonly IOpeningBlockedPiece[];

    /** Unresolved continuous brackets ordered by `(start, end, pair)`. */
    readonly undecided: readonly IOpeningUndecidedPiece[];
  }

  /**
   * Prove ordered continuous opening clearance pieces over a 1D time domain before
   * crossing-duration filtering or three-valued verdict reduction (#8813).
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * Owned by `@automovie/physics` (`src/internal/clearance/proveOpeningPieces.ts:13-159`). Orchestrates coarse-to-fine continuous clearance intervals over caller-supplied `ask`, `pairs`, `domain`, `gap`, `slacks`, `resolution`, `place`, `vary` and optional `bend`/`shapes`/`most` with no subject knowledge, reaction coupling, `node:` or `three` imports. Isolates unsupported/invalid inputs and budget exhaustion into ordered `undecided` brackets without collapsing distinct interruptions (`proveOpeningPieces.test.ts:19-141`). Implementation revision `5211413ce70` had 0 Physics failures in `unit (engine)` run `52459461403` job `162284694691` (at `98ac3431c2c5`), but that lane was red (3 Kinematics failures) so no full green engine CI pass verifies it.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Checked against `src/internal/clearance/proveOpeningPieces.ts:13-159` and `proveOpeningPieces.test.ts:19-141`:
   * - Demand, early exits | used | Returns immediately with 0 `ask` calls when `pairs.length === 0` (`proveOpeningPieces.test.ts:75-100`) and rejects invalid domains/gaps/slacks without calling `ask` (`proveOpeningPieces.ts:20-39`).
   * - Staging, adaptive subdivision, pruning | used | Refines only spans remaining unresolved between coarse and fine `slacks` (`until: "each"` with `gap + 2 * slack`), leaving proven-clear and already-blocked spans untouched on finer turns (`proveOpeningPieces.ts:61-147`).
   * - Independent groups, cancellation, backpressure, declared motion, closed forms, simulation, packing, symmetry, repetition, shared topology, selective detail, algebra, shared factors, recurrences, analytic derivatives, feasible ranges, linear programming, block solves, direct extrema, interpolation, polynomial and rational fits, least squares, minimax, instancing, GPU costs | inapplicable | Multi-slack driver over `AutoMoviePhysicsClearanceProof.Prove` delegating geometry and continuous proofs to `ask`.
   * - Shared results and proofs | used | Coalesces pairs sharing the same unresolved `[start, end]` interval into one batched `ask()` call so pose placement is shared across those pairs (`proveOpeningPieces.ts:65-71`).
   * - Solving, active traversal, bounded search, root isolation, stopping at tolerance, fitted bounds, discontinuities, exact fallback, final error check once | used | Delegates interval root/breach isolation to `ask` with `gap + 2 * slack` margin, preserving separate ordered blocked witnesses (`< gap`) and undecided brackets (`proveOpeningPieces.test.ts:19-60`).
   * - Flat expressions, stable order | used | Sorts output `blocked` and `undecided` deterministically by `(start, end, pair)` (`proveOpeningPieces.ts:150-151`).
   * - Copy avoidance | unresolved | Builds string map keys `` `${interval.start}\0${interval.end}` `` per unresolved span (`proveOpeningPieces.ts:67`), allocates `active.map(...)`, a fresh `place` wrapper closure and `Float64Array.of(resolution)` inside every interval iteration (`lines 81-91`); owner `@automovie/physics`, hoist reusable `Float64Array(1)` resolution buffer and avoid per-interval string-key and closure churn.
   * - Reuse | used | Consumes caller-supplied prepared `ask: Prove` directly with no global cache.
   * - Count | unresolved | `proveOpeningPieces.test.ts:75-100` proves 0 `ask` calls for empty `pairs`, but has zero work-count guard proving coarse-to-fine `slacks` uses fewer poses than fine-slack-only control, zero guard proving pair coalescing shares `place` calls across pairs, and zero N vs 2N scaling/allocation guard; owner `@automovie/physics`, add coarse-to-fine and pair-batching work-count controls.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Reuses caller's prepared `ask: Prove` closure across refinement turns with request-local interval queues discarded on return and no global cache or `WeakMap`. Unsatisfied because each turn allocates string keys, `active.map(...)`, `Float64Array.of(resolution)` and per-interval `place` wrappers (`proveOpeningPieces.ts:67-91`), coarse-to-fine / batching work-count controls are missing, and implementation revision `5211413ce70` has no full green `unit (engine)` CI pass.
   *
   * - satisfied: false
   */
  export function proveOpeningPieces(props: IOpeningPiecesProps): IOpeningPieces {
    return runOpeningPieces(props);
  }
}
