import type { AutoMovieGeometrySeparationOperations } from "@automovie/geometry";
import type {
  IAutoMovieRigSolid,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { joinClearances } from "../internal/clearance/joinClearances";
import { prepareClearance } from "../internal/clearance/prepareClearance";
import { prepareClearanceSelections } from "../internal/clearance/prepareClearanceSelections";

/** Prepare the solids of links once, so that many distances can be asked of them. */
export namespace AutoMoviePhysicsClearancePreparing {
  /** What is asked. */
  export interface IProps {
    /** All links of all bodies in one list, a carrier before what it carries. */
    readonly links: readonly ILink[];
  }

  /** One link. */
  export interface ILink {
    /**
     * Number of the link that carries it, smaller than its own, or -1 for the
     * world. A held body hangs on the link that holds it.
     */
    readonly parent: number;

    /**
     * Unit axis in the link's frame when it can only turn about that one line
     * against its parent, else `null`.
     */
    readonly line: IAutoMovieVector3 | null;

    /** Its solids in its own frame. */
    readonly solids: readonly IAutoMovieRigSolid[];
  }

  /** Links with everything that a distance needs of them. */
  export interface IPrepared {
    /**
     * The links as they were given, but for what is broken: a surface is mended or left
     * out, and a carrier that does not stand before its link is -1.
     */
    readonly links: readonly ILink[];

    /**
     * What is wrong with the solids or the carrier of each link, or `null`. A reading
     * takes what is there, and a proof answers `untested` for every pair of such a link.
     */
    readonly faults: readonly (string | null)[];

    /** Centre and radius of a ball around the solids of each link, four numbers each. */
    readonly balls: Float64Array;

    /**
     * Search trees of the surfaces that are no simple solids, by link and then in
     * the order of its solids. That of a ground that is no plane stands in world metres.
     * `null` where a solid needs none.
     */
    readonly trees: readonly (readonly (Float64Array | null)[])[];

    /**
     * Convex form of each solid, by link and then in the order of its solids. That of
     * a cylinder is a prism around it, in the axes of the cylinder. `null` for a mesh
     * and for a ground.
     */
    readonly cores: readonly (readonly (AutoMovieGeometrySeparationOperations.ISeparationCore | null)[])[];
  }

  /**
   * Compute balls, search trees and convex forms of the solids.
   *
   * Everything in the answer follows from the shapes and not from a pose, so one
   * preparation serves every second and every rig question of the same bodies. A
   * link without a solid has a radius of 0 and is never near anything.
   *
   * A carrier that stands behind what it carries, a surface that is no surface and a
   * ground whose height rule does not cover its boundary are told as errors. Everything
   * that can be read of them is there, with the reason at the link, and all other links are
   * as if they had come alone. The cost grows with the triangles and is paid once.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * Owned by `@automovie/physics` (`src/internal/clearance/prepareClearance.ts:6-11`, `prepareClearanceSelections.ts:23-286`). Prepares link bounding balls, triangle/ground BVH trees and convex separation cores strictly from caller-supplied `links` and solids, delegating convex core construction to `@automovie/geometry` (`AutoMovieGeometrySeparationOperations.prepareSeparationCore`) with no subject knowledge, reaction coupling, `node:` or `three` imports. Reports carrier-order, negative-size, empty-hull, invalid-mesh and partial-ground faults with usable partial output (`AutoMoviePhysicsClearancePreparing.test.ts:138-206`). Implementation revision `5211413ce70` had 0 Physics failures in `unit (engine)` run `52459461403` job `162284694691` (at `98ac3431c2c5`), but that lane was red (3 Kinematics failures) so no full green engine CI pass verifies it.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Checked against `prepareClearance.ts:6-11`, `prepareClearanceSelections.ts:23-286`, and `AutoMoviePhysicsClearancePreparing.test.ts`:
   * - Demand | used | Builds surface/ground trees only for meshes and non-plane terrains (`null` for simple convex solids and constant/plane grounds without depth) and convex cores only for convex solids (`AutoMoviePhysicsClearancePreparing.test.ts:75-81`).
   * - Early exits | used | Rejects invalid sizes and empty hulls before tree/core allocation and reuses shared `EMPTY_PREPARED` for links with 0 solids (`prepareClearanceSelections.ts:66-123`).
   * - Staging | used | Computes pose-independent balls, trees and convex cores once before pose/time queries.
   * - Independent groups, cancellation, backpressure, declared motion, solving, simulation, symmetry, repetition, shared topology, selective detail, active traversal, recurrences, analytic derivatives, feasible ranges, bounded search, root isolation, linear programming, block solves, stopping at tolerance, direct extrema, adaptive subdivision, interpolation, polynomial and rational fits, least squares, minimax, instancing, GPU costs | inapplicable | One-pass static shape validation, BVH construction and bounding-ball enclosure.
   * - Shared results and proofs | used | Deduplicates repeated identical valid `IAutoMovieRigSolid` references within a single `prepare()` call via local `known` and `singleLists` maps.
   * - Closed forms | used | Computes exact bounding balls and cylinder circumscribing prism (`CYLINDER_SIDES`) analytically (`AutoMoviePhysicsClearancePreparing.test.ts:53-73`).
   * - Packing, flat expressions, stable order | used | Packs link bounding balls into one contiguous `Float64Array(4 * N)` and preserves declared link/solid/error order (`AutoMoviePhysicsClearancePreparing.test.ts:174-206`).
   * - Pruning | used | Produces link bounding balls and surface/ground BVH trees consumed by downstream clearance pruning.
   * - Copy avoidance | unresolved | `prepareClearance.ts:10` instantiates `prepareClearanceSelections()` (allocating 4 `Map`s and retaining `known`/`singleLists`/`singleAliases`/`multiLists` entries even for a one-shot call that immediately discards the closure!), and `prepareClearanceSelections.ts:165` allocates a fresh `trees[link]!.map(...)` array per link just to mask terrain trees for `encloseLink`; owner `@automovie/physics`, skip cross-call retention maps on one-shot `prepare()` and avoid per-link `.map()` allocation.
   * - Algebra, shared factors, fitted bounds, discontinuities, exact fallback, final error check once | used | Outward cylinder prism bound (`< 0.13%` radius over-enclosure, `AutoMoviePhysicsClearancePreparing.test.ts:72`), linear length-unit rescaling (`lines 234-263`), and mesh mending/open fallback on torn surfaces (`lines 146-156`).
   * - Reuse | used | Calls `@automovie/geometry` `prepareSeparationCore` directly with no global cache.
   * - Count | unresolved | `AutoMoviePhysicsClearancePreparing.test.ts` checks geometry/faults/scaling only; no work-count or N vs 2N allocation guard exists for `prepare()`, nor a control proving zero wasted retention-map work on one-shot calls; owner `@automovie/physics`, add one-shot fast path and work-count/allocation guard.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Calls `@automovie/geometry` `prepareSeparationCore` directly and returns request-scoped `IPrepared` arrays with no global cache or `WeakMap`. Unsatisfied because one-shot `prepare()` delegates through `prepareClearanceSelections()` allocating and populating four unused retention `Map`s plus per-link `trees[link].map(...)` arrays (`prepareClearance.ts:10`, `prepareClearanceSelections.ts:24-28,165-177`), lacks work-count guards, and implementation revision `5211413ce70` has no full green `unit (engine)` CI pass.
   *
   * - satisfied: false
   */
  export function prepare(
    props: IProps,
  ): IAutoMovieStagingResult<IPrepared, IPrepared> {
    return prepareClearance(props);
  }

  /**
   * Prepare successive selections of one immutable collection. Valid solids share
   * trees and convex forms by reference. Repeated lists also share their bounds and
   * the immutable list used by proofs until the caller releases this function.
   * List shapes made for just one pose in `temporary` to leave them out of storage.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * Owned by `@automovie/physics` (`src/internal/clearance/prepareClearanceSelections.ts:23-286`). Creates a request-scoped memoizing preparer over caller-supplied `links` and optional `temporary` solid set, delegating convex cores to `@automovie/geometry` with no subject knowledge, reaction coupling, `node:` or `three` imports. Re-emits faults in request order for broken shapes without caching broken entries (`AutoMoviePhysicsClearancePreparing.test.ts:23-51,83-112`). Implementation revision `5211413ce70` had 0 Physics failures in `unit (engine)` run `52459461403` job `162284694691` (at `98ac3431c2c5`), but that lane was red (3 Kinematics failures) so no full green engine CI pass verifies it.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Checked against `prepareClearanceSelections.ts:23-286` and `AutoMoviePhysicsClearancePreparing.test.ts:23-51,83-112`:
   * - Demand, early exits | used | Checks `EMPTY_PREPARED`, `singleAliases`, `multiLists`, `singleLists` and `known` before building cores/trees; skips storage for `temporary` solids and broken shapes (`AutoMoviePhysicsClearancePreparing.test.ts:23-51`).
   * - Staging, shared results and proofs | used | Shares valid `tree`, `core` and local `ball` across repeated selections regardless of carrier parent changes (`prepareClearanceSelections.ts:62-92`).
   * - Independent groups, cancellation, backpressure, declared motion, solving, simulation, symmetry, repetition, shared topology, selective detail, pruning, active traversal, recurrences, analytic derivatives, feasible ranges, bounded search, root isolation, linear programming, block solves, stopping at tolerance, direct extrema, adaptive subdivision, interpolation, polynomial and rational fits, least squares, minimax, instancing, GPU costs | inapplicable | Request-scoped shape preparation cache with no iterative solve or simulation.
   * - Closed forms | used | Analytically computes bounding balls and cylinder prism cores on cache misses.
   * - Packing, flat expressions, stable order | used | Copies cached 4-double `ball` into contiguous `Float64Array(4 * N)` and preserves request error order (`AutoMoviePhysicsClearancePreparing.test.ts:83-112`).
   * - Copy avoidance | unresolved | Allocates a per-link `trees[link]!.map(...)` array on every cache miss (`prepareClearanceSelections.ts:165`) and copies `ball.slice()` when storing; owner `@automovie/physics`, avoid intermediate `.map()` array in `encloseLink`.
   * - Algebra, shared factors, fitted bounds, discontinuities, exact fallback, final error check once | used | Identical bounds, mending and diagnostics to `prepare()` (`AutoMoviePhysicsClearancePreparing.test.ts:43`).
   * - Reuse | unresolved | `singleAliases` and `multiLists` cap at 256 entries, but `known` (`Map<IAutoMovieRigSolid, IShape>`) and `singleLists` (`Map<IAutoMovieRigSolid, IPreparedList>`) have zero capacity bound or eviction (`prepareClearanceSelections.ts:24-28`), risking unbounded memory retention when distinct non-`temporary` solids arrive across long sequences; owner `@automovie/physics`, bound `known`/`singleLists` or expose explicit release/capacity.
   * - Count | unresolved | `AutoMoviePhysicsClearancePreparing.test.ts:23-51` proves 0 `transform` re-reads on cached solid reuse vs fresh solid build, but lacks N vs 2N scaling, eviction/retained-bytes bounds and an unoptimized fresh-`prepare()` control; owner `@automovie/physics`, add capacity bounds and N vs 2N / eviction controls.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Owns request-scoped maps (`known`, `singleLists`, `singleAliases`, `multiLists`) released only when the caller drops the returned closure; no global cache or `WeakMap`. Reuses valid solids/trees/cores across selections (`AutoMoviePhysicsClearancePreparing.test.ts:23-51`). Unsatisfied because `known` and `singleLists` have no capacity cap or eviction (`prepareClearanceSelections.ts:24-28`), eviction/retained-bytes controls are absent, and implementation revision `5211413ce70` has no full green `unit (engine)` CI pass.
   *
   * - satisfied: false
   */
  export function prepareSelections(): (
    props: IProps,
    temporary?: ReadonlySet<IAutoMovieRigSolid>,
  ) => ReturnType<typeof prepare> {
    return prepareClearanceSelections();
  }

  /**
   * Put links that were prepared apart behind each other, as if they had been prepared together.
   *
   * Nothing of a solid is computed again, and its trees and forms are those of its part. A
   * carrier is a link of the same part, so its number moves with it. The cost grows with the
   * number of links.
   *
   * @param props.parts The prepared links of each body, in the order of the bodies.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * Owned by `@automovie/physics` (`src/internal/clearance/joinClearances.ts:4-25`). Concatenates caller-supplied prepared body sets into one `IPrepared`, offsetting only non-negative carrier `parent` indices with no subject knowledge, reaction coupling, `node:` or `three` imports. Matches bit-identical joint preparation across empty, single and multi-body inputs (`AutoMoviePhysicsClearancePreparing.test.ts:208-232`). Implementation revision `5211413ce70` had 0 Physics failures in `unit (engine)` run `52459461403` job `162284694691` (at `98ac3431c2c5`), but that lane was red (3 Kinematics failures) so no full green engine CI pass verifies it.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Checked against `joinClearances.ts:4-25` and `AutoMoviePhysicsClearancePreparing.test.ts:208-232`:
   * - Demand, early exits | used | Returns `parts[0]!` immediately with zero copies when `parts.length === 1` (`joinClearances.ts:7`).
   * - Staging, shared results and proofs, reuse | used | Reuses existing `trees`, `cores` and root `link` objects (`parent < 0`) by reference without rebuilding any solid geometry.
   * - Independent groups, cancellation, backpressure, declared motion, closed forms, solving, simulation, symmetry, repetition, shared topology, selective detail, pruning, active traversal, algebra, shared factors, recurrences, analytic derivatives, feasible ranges, bounded search, root isolation, linear programming, block solves, stopping at tolerance, direct extrema, adaptive subdivision, interpolation, polynomial and rational fits, least squares, minimax, fitted bounds, discontinuities, exact fallback, final error check once, instancing, GPU costs | inapplicable | Pure array concatenation and parent-index rebasing over already-prepared structures.
   * - Packing, flat expressions, stable order | used | Packs concatenated `balls` into one `Float64Array(4 * totalLinks)` via `TypedArray.set` in declared body and link order.
   * - Copy avoidance | unresolved | Runs three separate `parts.flatMap(...)` passes for `faults`, `trees` and `cores` (`joinClearances.ts:20-23`) instead of pre-sizing arrays in the single existing loop; owner `@automovie/physics`, fuse into one pre-sized pass.
   * - Count | unresolved | `AutoMoviePhysicsClearancePreparing.test.ts:208-232` verifies output parity only; zero work-count guard proves `join` skips solid re-preparation vs fresh `prepare()` or bounds allocations at N vs 2N links; owner `@automovie/physics`, add work-count guard vs fresh `prepare()`.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Shares prepared `trees`, `cores` and root links by reference with zero rebuilds and no global cache or `WeakMap`, returning `parts[0]` directly for single-part input. Unsatisfied due to three extra `flatMap` passes (`joinClearances.ts:20-23`), missing work-count proof vs fresh `prepare()`, and no full green `unit (engine)` CI pass on implementation revision `5211413ce70`.
   *
   * - satisfied: false
   */
  export function join(
    props: { readonly parts: readonly IPrepared[] },
  ): IPrepared {
    return joinClearances(props.parts);
  }
}
