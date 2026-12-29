import { prepareClearanceQuery } from "../internal/clearance/prepareClearanceQuery";
import type { AutoMoviePhysicsClearanceReading } from "./AutoMoviePhysicsClearanceReading";

/** Read the same ordered clearance pairs at several poses. */
export namespace AutoMoviePhysicsClearance {
  /** Geometry and pair order captured at preparation. */
  export type IProps = Pick<AutoMoviePhysicsClearanceReading.IProps, "bodies" | "pairs">;

  /**
   * Read at poses in link order, with an optional pruning distance in metres.
   *
   * Supply prepared pair indices to read just those pairs in that order. Repetitions count
   * separately, and findings name positions in this request. Omit the indices for all pairs.
   */
  export type Reader = (
    places: Float64Array,
    near?: number,
    selection?: readonly number[],
  ) => ReturnType<typeof AutoMoviePhysicsClearanceReading.read>;

  /**
   * Keep the prepared bodies and a copy of the pair definitions for this reader's lifetime.
   *
   * The bodies are shared and not copied, so their arrays must stay as they were prepared. Each
   * call gives independent witnesses and findings.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * Owned by `@automovie/physics` (`src/internal/clearance/prepareClearanceQuery.ts:9-42`, `readClearances.ts:14-200`, `prepareClearanceReader.ts:22-167`). Captures caller-supplied prepared `bodies` and ordered `pairs` to evaluate narrowphase distances at arbitrary caller `places`, optional `near` cutoff and optional `selection` with no subject knowledge, reaction coupling, `node:` or `three` imports. Preserves ordered findings and independent outputs (`AutoMoviePhysicsClearance.test.ts:32-216`). Implementation revision `5211413ce70` had 0 Physics failures in `unit (engine)` run `52459461403` job `162284694691` (at `98ac3431c2c5`), but that lane was red (3 Kinematics failures) so no full green engine CI pass verifies it.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Checked against `prepareClearanceQuery.ts:9-42`, `readClearances.ts:26-199`, `prepareClearanceReader.ts:74-166`, `readLinkDistance.ts:18-86`, and `AutoMoviePhysicsClearance.test.ts`:
   * - Demand | used | Gathers solids only for links referenced by `props.pairs` (`prepareClearanceQuery.ts:13`), screens far pairs via bounding-ball `readBallDistance >= upperSum(gap, near)` (`prepareClearanceReader.ts:93-95`), and skips unchosen pairs when `selection` is supplied (`AutoMoviePhysicsClearance.test.ts:59-118`).
   * - Early exits | unresolved | Fast path in `readClearances.ts:29-67` requires `selection === undefined`, so every `selection` call falls back to the slow path (allocating `selection.map`, `errors`, `lost = new Set()`, `warnings`, re-validating links and allocating per-pair closures); owner `@automovie/physics`, extend pre-validated fast path to in-range `selection`.
   * - Staging | used | Precomputes `faults`, `allValid`, `requiredPlaces`, gathered solids, roundness spreads and one `IClearanceWorkspace` once at `prepare()` (`AutoMoviePhysicsClearance.test.ts:120-215`).
   * - Independent groups, cancellation, backpressure, declared motion, simulation, symmetry, repetition, shared topology, selective detail, recurrences, analytic derivatives, linear programming, block solves, direct extrema, adaptive subdivision, interpolation, polynomial and rational fits, least squares, minimax, instancing, GPU costs | inapplicable | Stateless per-pose distance reader over pre-listed pairs with no time stepping, simulation or curve fitting.
   * - Shared results and proofs | used | Shares prepared `bodies.balls`, `trees`, `cores` and pre-validated `faults` across all pose queries.
   * - Closed forms, solving | used | Uses closed-form sphere/bounding-ball screening first, then convex GJK/EPA or surface-tree narrowphase via `@automovie/geometry` separation cores.
   * - Packing, flat expressions, stable order | used | Reads packed 7-double-per-link `places` and 4-double-per-link `balls` in declared pair/solid order (`AutoMoviePhysicsClearance.test.ts:32-57`).
   * - Pruning, active traversal | unresolved | Link-level bounding-ball pruning runs before narrowphase (`AutoMoviePhysicsClearance.test.ts:59-118`, 0 vertex reads on pruned solids), but `readLinkDistance.ts:33-46` iterates all `|a| * |b|` solid pairs linearly without a per-link solid hierarchy when links hold many solids; owner `@automovie/physics`, evaluate link-solid broadphase or document solid-count bound.
   * - Copy avoidance | unresolved | `prepareClearanceQuery.ts:38-41` allocates fresh `{ bodies, pairs, places, ... }` and `{ reader, faults, allValid, requiredPlaces, selection }` objects on every pose call, and `readClearances.ts:39-53` allocates closure `onExhausted` per pose call even when nothing exhausts; owner `@automovie/physics`, pass fields directly and hoist exhaustion handler.
   * - Algebra, shared factors, feasible ranges, bounded search, root isolation, stopping at tolerance, fitted bounds, discontinuities, exact fallback, final error check once | used | Outward `upperSum(gap, near)` cutoff, exact sign preservation when world witnesses round together (`AutoMoviePhysicsClearance.test.ts:32-57`), and uncertainty warning on exhausted surface refinement.
   * - Reuse | used | Reuses `IClearanceReader` and GJK/EPA workspace across poses with 0 `bodies.links` re-reads on repeated valid calls at N=8 and 2N=16 (`AutoMoviePhysicsClearance.test.ts:120-215`) and no global cache.
   * - Count | unresolved | `AutoMoviePhysicsClearance.test.ts:59-215` verifies 0 `cores` re-gathers, 0 `bodies.links` re-reads on fast path at N=8 and 2N=16, and `<= 3` vertex reads on winning sphere vs 0 on pruned spheres, but lacks an unoptimized control on `selection` fast-path work and does not bound per-pose JS object/closure allocations or `O(|a|*|b|)` solid-pair visits; owner `@automovie/physics`, fix `selection`/per-pose allocations and add work-count controls.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Keeps request-scoped copied `pairs`, `faults`, `solidsByLink`, `roundnessByLink`, `ball` scratch and one `IClearanceWorkspace` inside the returned `Reader` closure; shares `bodies` without copying and uses no global cache or `WeakMap`. Released when caller drops `Reader`. Unsatisfied because `selection !== undefined` bypasses the fast path (`readClearances.ts:30`), per-pose calls allocate wrapper objects and `onExhausted` closures (`prepareClearanceQuery.ts:38-41`, `readClearances.ts:39-53`), and implementation revision `5211413ce70` has no full green `unit (engine)` CI pass.
   *
   * - satisfied: false
   */
  export function prepare(props: IProps): Reader {
    return prepareClearanceQuery(props);
  }
}
