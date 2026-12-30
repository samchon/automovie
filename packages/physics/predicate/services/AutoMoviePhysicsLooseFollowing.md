# src/services/AutoMoviePhysicsLooseFollowing.ts#AutoMoviePhysicsLooseFollowing.choose

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The reported outcomes apply only to earlier implementations. Physics lacks independent review and current consumer results. Compare a prescribed carrier, a lagging strand and a request requiring simulation. Count the branch decisions and actual simulation starts downstream.

Requested result: movement-method dispatch (`{ by: "lag" | "pose" | "simulation", because: "asked" | "stated" | null }`) for one loose part based on its matter kind (`type`), author simulation flag (`simulated`), and stated interactions (`stated`), owned by Physics (`AutoMoviePhysicsLooseFollowing.choose` delegating to `src/internal/loose-simulation/chooseMover.ts`).

The decision traces strictly to `type`, `simulated`, and `stated` without reading trajectory curves, embedding subject-specific rules, performing geometry queries, or scheduling kinematics, ensuring a loose part uses one consistent mover across its lifetime. Full unit suite `src/internal/loose-simulation/followLoose.test.ts` (`12/12`) passed.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Short-circuits on `simulated === true` and `type === "joints"` without inspecting `stated`, and exits `stated.every(...)` on the first statement outside `SHOWN` (`"shaped"`, `"met"`, `"immersed"`).
- Physical response: Reviewed and applied. Gates whether a part is resolved by kinematic pose, critically damped lag following, or full force-based loose simulation so simulation starts only when explicitly asked or required by force-bearing statements (`"held"`, `"pushed"`, `"cut"`).
- Coupling: Reviewed and inapplicable. Classifies one loose part independently before grouping or simulation.
- Collision pruning: Reviewed and inapplicable. No solids, broadphase, narrowphase, or winding tests exist.
- Continuous clearance: Reviewed and inapplicable. Static declaration dispatch with no motion interval or clearance check.
- Contact and convergence: Reviewed and inapplicable. Direct set-membership rule with zero solver rounds.
- Approximation: Reviewed and inapplicable. Exact boolean dispatch over the closed `IStated` union with no approximation.
- Total cost: Reviewed and applied. Executes O(1) on `simulated` or `"joints"` and O(S) at worst (`S = stated.length`) with a module-level `SHOWN` set and one two-field result object allocation; verified by `followLoose.test.ts` (`12/12`).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Direct calculation is justified because `chooseMover` performs a tiny O(S) lookup against the module-constant `SHOWN` set with no per-request hierarchy or cache.

No duplicate calculations or global mutable caches exist, and `followLoose.test.ts` (`12/12`) verifies `restores the mover after editing statements and explicit simulation on the same choice` against fresh `choose(...)`.

- satisfied: false

# src/services/AutoMoviePhysicsLooseFollowing.ts#AutoMoviePhysicsLooseFollowing.follow

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Open proof for Physics on this revision. [prepareSpan](../../src/internal/loose-simulation/prepareSpan.ts) now creates the reaction system separately from its lagging points and meshes. Check a lag-only call and a call that later requests reactions. Compare changed and restored contacts with fresh trajectories and count preparations, including wall solids.

Requested result: lag-followed loose-part motion in `AutoMoviePhysicsLooseSimulation.ISimulated` format (`loose`, `end`, `depth`, `step`, empty `pieces`/`loads`/`pushed`/`events`/`assumed`/`undamped`) with findings in `IAutoMovieStagingResult`, owned by Physics (`AutoMoviePhysicsLooseFollowing.follow` delegating to `src/internal/loose-simulation/followLoose.ts`, `hangPoints.ts`, `lagPiece.ts`, `prepareSpan.ts`, and `pullPoints.ts`).

Every point integrates critically damped pendulum/stated-lag following toward its carrier's rest hang under gravity, fields, fluids, and solid keep-out while excluding `"joints"` parts with an `"unsupported"` finding and carrying unheld parts via `carryMatter`. No subject-specific branches, static geometry ownership leaks, or kinematics scheduling appear. Full unit suites `src/internal/loose-simulation/followLoose.test.ts` (`12/12`), `followLoose.cubic.test.ts` (`6/6`), `runLoose.test.ts` (`12/12`), and `prepareSpan.test.ts` (`5/5`) passed.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied in `pullPoints.ts`, `followLoose.ts`, `lagPiece.ts`, and `prepareSpan.ts` (`followLoose.test.ts` `12/12`, `followLoose.cubic.test.ts` `6/6`, `runLoose.test.ts` `12/12`, and `prepareSpan.test.ts` `5/5` passed): `pullPoints` evaluates `readSurface(wave, frame, second, place)` once per point and passes that displaced `surface` into `readFluid(..., surface)` for wetting and drag instead of reading the wave surface twice (`2 * count` vs `3 * count` wave reads across Phillips sea and Gerstner waves at `count = 8, 16` with force parity `< 1e-12` in `runLoose.test.ts`), skips `laws.filter(...)` and per-point `[...places.subarray(...)]`/`.reduce`/`.map` allocations by scanning active laws directly and reusing one hoisted `place` tuple and scalar arithmetic, while `followLoose`/`prepareSpan` skips stationary quiet spans (`isStationaryLagSpan`), carries unheld parts without lag stepping (`carryMatter`), partitions `joints` and `points` in one pass, shares one request-scoped `rules` cache across spans, and passes lightweight lag mode (`prepareSpan(..., rules, true)`) skipping unused constraint-system setup.
- Physical response: Reviewed and applied. Computes critically damped second-order lag response against prescribed carrier motions with zero full-physics simulation starts, zero friction/impulse loops, and no back-reaction onto led carriers.
- Coupling: Reviewed and applied. Follows each point chain independently against its carrier and local keep-out solids without multi-part coupling, matching the `choose` contract that excludes inter-part force coupling.
- Collision pruning: Reviewed and applied (`followLoose.test.ts` `12/12`, `followLoose.cubic.test.ts` `6/6`, `runLoose.test.ts` `12/12`). Filters span and mesh pairs to single-point non-passing pairs (`points.length === 1 && rule.kind !== "passes"`) and takes the adaptive collision-free `lagPiece` path whenever `pairs.length === 0`, avoiding fixed 1/60 s contact frames when no solids are near; when `pairs.length > 0`, steps `listFrames` with `keepOut` over only the filtered non-passing pairs.
- Continuous clearance: Reviewed and inapplicable. Projects points out of nearby solids per step (`keepOut`) rather than proving continuous swept clearance over intervals.
- Contact and convergence: Reviewed and applied (`followLoose.test.ts` `12/12`, `followLoose.cubic.test.ts` `6/6`, `runLoose.test.ts` `12/12`). Adaptive step-doubling in `lagPiece` controls end and midpoint cubic errors against `one.distance`, stops at `minStep = Math.max(one.time, (end - start) / 4096)`, and emits a `"missed"` finding whenever the minimum step still leaves error above `one.distance`.
- Approximation: Reviewed and applied (`followLoose.test.ts` `12/12`, `followLoose.cubic.test.ts` `6/6`, `runLoose.test.ts` `12/12`). Approximates carrier-driven secondary motion by critically damped lag and cubic-piece interpolation over polynomial knots (`listPieceKnots`) with explicit error verification at midpoint and endpoint (`Math.max(2 * ends, middles) <= tolerance`), emitting `"missed"` findings when accuracy cannot be met within `minStep`.
- Total cost: Reviewed and applied (`followLoose.test.ts` `12/12`, `followLoose.cubic.test.ts` `6/6`, `runLoose.test.ts` `12/12`, `prepareSpan.test.ts` `5/5` passed): `pullPoints` cuts displaced water reads on wet lag points by 1/3 (`2 * count` vs `3 * count` at `count = 8, 16`) and eliminates `falls.set([...])`, `laws.filter`, `[...places.subarray]`, `.reduce`, and `.map` per-point allocations; `followLoose`/`lagPiece`/`prepareSpan` add lightweight lag `prepareSpan`, shared `rules` cache, loop-built `pairs`, scalar `depth`/`step` aggregation without stack spreads, direct 6-scalar `hang(...)` calls, and bounded single-step `retry` sample reuse cleared on accept.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Preparing `prepareLoose` and `prepareLag` once per request before iterating spans is justified because rest shapes, chain hierarchies, and law readers stay invariant across frames, `pullPoints` reuses the single `readSurface` sample for both wetting and `readFluid` drag/velocity (`2 * count` vs `3 * count` at `count = 8, 16` in `runLoose.test.ts` `12/12`), `followLoose` shares one request-scoped `rules` cache across spans, and `lagPiece` shares the seven hang evaluations across its whole-and-two-half comparison plus bounded single-step `retry` reuse. No global caches exist, and `followLoose.test.ts` (`12/12`) plus `runLoose.test.ts` (`12/12`) verify edit/restore parity against fresh inputs (`restores followed cord end state and findings after editing and undoing bend stiffness` and `level = 0, 0.375, 0` wave level restore).

- satisfied: false
