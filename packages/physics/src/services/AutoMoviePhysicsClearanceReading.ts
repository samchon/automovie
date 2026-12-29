import type {
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readClearances } from "../internal/clearance/readClearances";
import type { AutoMoviePhysicsClearancePreparing } from "./AutoMoviePhysicsClearancePreparing";
import type { AutoMoviePhysicsClearanceProof } from "./AutoMoviePhysicsClearanceProof";

/** Read how near solids are to each other at one pose. */
export namespace AutoMoviePhysicsClearanceReading {
  /** What is asked. */
  export interface IProps {
    /** The solids. */
    readonly bodies: AutoMoviePhysicsClearancePreparing.IPrepared;

    /** The pairs. */
    readonly pairs: readonly AutoMoviePhysicsClearanceProof.IPair[];

    /** Place and attitude of every link, seven numbers each, as in the proof. */
    readonly places: Float64Array;

    /**
     * Metres beside the gap beyond which only a lower bound of the distance is
     * needed. Absent, every distance is exact.
     *
     * @minimum 0
     */
    readonly near?: number;
  }

  /** The distance of one pair. */
  export interface IReading {
    /** Metres between the surfaces, negative for a depth. */
    readonly distance: number;

    /**
     * Whether it is the distance itself. Else it is a bound: below it because the pair is
     * far or because several solids of a wall hold `a` together, or a depth that is there
     * where `a` cuts a surface of triangles and may lie deeper. Over a ground that is drawn
     * in triangles it is off by the height between them and the rule at most.
     */
    readonly exact: boolean;

    /** Nearest point of `a`, or its deepest one, in the world. */
    readonly pointA: IAutoMovieVector3;

    /** The same of `b`. */
    readonly pointB: IAutoMovieVector3;

    /** Unit direction from `a` to `b` in which they part soonest. */
    readonly normal: IAutoMovieVector3;
  }

  /**
   * Give distance, nearest points and direction of each pair.
   *
   * It speaks of this one pose and proves nothing about the time around it. For an
   * inner pair the distance is what is left to the wall. The answers stand in the
   * order of the pairs, and equal input gives equal output. Of several points at the
   * same distance the first in the order of the solids is taken.
   *
   * A cylinder is read as the prism around it, so its distance may be too short by 0.12
   * percent of its radius, and never too long. A ground is solid below its face and
   * within its boundary.
   *
   * A pair whose link has no solid is told as `missing`, and one without a distance as
   * `unsupported`: two grounds, or a ground or an open surface around something. Its place in
   * the answer is `null` then, and all others have their reading. The cost grows with the
   * pairs that are nearer than `near`.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * Owned by `@automovie/physics` (`src/internal/clearance/readClearances.ts:14-199`, `prepareClearanceReader.ts:22-167`). Evaluates signed clearance, nearest/deepest witnesses and parting normal at one caller-supplied pose strictly from caller `bodies`, `pairs`, `places` and optional `near` cutoff, delegating convex GJK/EPA to `@automovie/geometry` separation cores with no subject knowledge, reaction coupling, `node:` or `three` imports. Reports negative `near`, short `places`, missing solids, bad link indices and unsupported pairs in order while returning partial readings (`AutoMoviePhysicsClearanceReading.test.ts:404-428`). Implementation revision `5211413ce70` had 0 Physics failures in `unit (engine)` run `52459461403` job `162284694691` (at `98ac3431c2c5`), but that lane was red (3 Kinematics failures) so no full green engine CI pass verifies it.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Checked against `readClearances.ts:68-199`, `prepareClearanceReader.ts:22-167`, `readLinkDistance.ts:18-86`, and `AutoMoviePhysicsClearanceReading.test.ts`:
   * - Demand | used | Gathers solids only for valid pairs' links (`readClearances.ts:161-163`), skips narrowphase when bounding-ball `readBallDistance >= upperSum(gap, near)` (`prepareClearanceReader.ts:93-95`), and skips `readBallDistance` inside `readLinkDistance` when single-solid `apart` already checked the link ball (`lines 99-103`).
   * - Early exits | used | Skips invalid pairs (`lost.has(number)` -> `null`) and stops `inside` convex wall checks early once `trial.near >= limit` (`readLinkDistance.ts:69`).
   * - Staging | unresolved | One-shot `read()` reconstructs `prepareClearanceReader` (including `solidsByLink`, `roundnessByLink`, `IClearanceWorkspace` and an unused `validCache` `Map`) on every call (`readClearances.ts:161-163`, `prepareClearanceReader.ts:45`); callers reading multiple poses must use `AutoMoviePhysicsClearance.prepare`, and `validCache` is never used by `readPair`; owner `@automovie/physics`, omit `validCache` allocation unless `readBatch` is invoked.
   * - Independent groups, cancellation, backpressure, declared motion, simulation, symmetry, repetition, shared topology, selective detail, recurrences, analytic derivatives, linear programming, block solves, direct extrema, adaptive subdivision, interpolation, polynomial and rational fits, least squares, minimax, instancing, GPU costs | inapplicable | Single-pose geometric distance evaluation across caller-supplied pairs.
   * - Shared results and proofs | used | Shares caller-prepared `bodies.balls`, `trees` and `cores` across all pairs in the batch (`AutoMoviePhysicsClearanceReading.test.ts:430-492`).
   * - Closed forms, solving | used | Closed-form sphere/plane/ball bounds before convex GJK/EPA or surface/ground tree narrowphase.
   * - Packing, flat expressions, stable order | used | Reads contiguous 7-double `places` and 4-double `balls` in declared pair and solid order with A->B->A and permutation parity (`AutoMoviePhysicsClearanceReading.test.ts:392-402,430-492`).
   * - Pruning, active traversal | unresolved | Link-level ball pruning and surface BVH traversal prune distant geometry, but `readLinkDistance.ts:33-46` loops `O(|a| * |b|)` over solids within a link pair without a per-link solid hierarchy; owner `@automovie/physics`, evaluate solid-list broadphase or bound solid counts.
   * - Copy avoidance | unresolved | `readClearances.ts:183-197` allocates a fresh closure `(uncertainty) => { ... }` for every pair in `pairs.map(...)` even when no pair exhausts refinement, plus intermediate `pairs.flatMap(...)` and `lost = new Set()` even when all pairs are valid; owner `@automovie/physics`, share one exhaustion callback and defer error/warning arrays.
   * - Algebra, shared factors, feasible ranges, bounded search, root isolation, stopping at tolerance, fitted bounds, discontinuities, exact fallback, final error check once | used | Outward `upperSum(gap, near)`, `0.12%` cylinder prism lower bound (`AutoMoviePhysicsClearanceReading.test.ts:212-218`), exact sign preservation across `2^-545..2^515` scaling and `1.8e16` translations (`lines 65-145`), and warning on exhausted surface refinement.
   * - Reuse | used | Reuses caller-prepared `bodies` directly with no global cache.
   * - Count | unresolved | `AutoMoviePhysicsClearanceReading.test.ts` checks accuracy, scaling, reversal and pruned-bound inequality (`lines 486-491`), but has zero work-count guard proving `near` pruning reduces narrowphase visits vs `near: undefined` or bounding per-call allocations/closures at N vs 2N pairs; owner `@automovie/physics`, fix per-pair closure/`validCache` waste and add work-count guards.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Reuses caller-prepared `bodies` (`balls`, `trees`, `cores`) with request-local `IClearanceWorkspace` discarded on return and no global cache or `WeakMap`. Unsatisfied because one-shot `read()` allocates an unused `validCache` `Map` (`prepareClearanceReader.ts:45`), per-pair exhaustion closures (`readClearances.ts:183-197`) and `Set`/`flatMap` temporaries even on valid inputs, lacks work-count guards in `AutoMoviePhysicsClearanceReading.test.ts`, and implementation revision `5211413ce70` has no full green `unit (engine)` CI pass.
   *
   * - satisfied: false
   */
  export function read(
    props: IProps,
  ): IAutoMovieStagingResult<readonly IReading[], readonly (IReading | null)[]> {
    return readClearances(props);
  }
}
