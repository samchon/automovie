# src/services/AutoMoviePhysicsFluidDrag.ts#AutoMoviePhysicsFluidDrag.measureArea

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The reported outcomes apply only to earlier implementations. Physics lacks independent review and current consumer results. Compare the exposed areas of compound and empty links, including a solid edit and its undo, and count visited links, solids and fallback findings.

`@automovie/physics` owns measuring the effective projected fluid drag area `C_D * A` (m^2; Munson et al., ch. 9, eq. 9.21) of resting links under an inviscid stream approaching from `out`, using the exact same solid-area projection (`prepareFlowSolid`) as the simulation fluid influence law (`src/services/AutoMoviePhysicsFluidDrag.ts#measureArea`, delegating to `src/internal/fluid-drag/measureLinksDragArea.ts`). Every output area and finding (`range` for zero or infinite `out`, `reference` for a solid-bearing link missing from `frames`, single `missing` warning when `flow?.drag` is omitted) traces directly to caller `links`, `frames`, `out`, and `flow`. It serves arbitrary solid mixes (boxes, spheres, meshes), multi-link rigs, subnormal directions (`Number.MIN_VALUE`), and quadratic length rescaling (`sL^2`) without subject-specific branches. Full unit file `src/services/AutoMoviePhysicsFluidDrag.test.ts` passed (`10/10`).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied in `measureLinksDragArea.ts` (`10/10` passed): exits immediately with `0` and `range` error when `outLength === 0 || outLength === Infinity`, skips links with `solids.length === 0`, iterates `links` in a single indexed `for` loop (`reads === count` at `N = 8, 16`, eliminating `.filter()`, `.reduce()`, and `O(L^2)` `findIndex`), handles subnormal directions via `normalizeSmallDirection` only when `outLength < 2^-1022`, and emits at most one `missing` warning for defaulted `DRAG` across all links.
- Physical response: Reviewed and applied; exact closed-form projected area sum matching `prepareFluidLaw` with 0 simulation starts.
- Coupling: Reviewed and inapplicable; static link-by-link drag area sum (0 coupled groups).
- Collision pruning: Reviewed and inapplicable; 0 collision pairs or broadphase visits.
- Continuous clearance: Reviewed and inapplicable; static rest-pose area query.
- Contact and convergence: Reviewed and inapplicable; 0 solver rounds.
- Approximation: Reviewed and applied; exact projected ellipsoid/solid area formula using `AutoMovieGeometryMath.hypot`, `normalizeSmallDirection` for subnormals (`measureArea(Number.MIN_VALUE)` equals `measureArea(1)`), and `AutoMovieGeometryQuaternion.rotateVector`, rescaling as `sL^2` within `1e-9`.
- Total cost: Reviewed and applied in `measureLinksDragArea.ts` (`10/10` passed): `O(L + S)` single indexed pass (`reads === count` guarded at `N = 8, 16`) with zero `.filter()` or `findIndex` quadratic scans, delegating per-solid projection to `prepareFlowSolid` (single shared owner with `prepareFluidLaw`, avoiding formula duplication) and releasing per-solid descriptors on return.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`measureArea` normalizes `out` once before iterating links, reuses the shared `prepareFlowSolid` law so resting measurement matches simulation drag identically, and holds zero global caches. Direct one-shot computation is justified for rest-pose drag measurement, and `src/services/AutoMoviePhysicsFluidDrag.test.ts` (`10/10`) verifies `reports failed projections in order and restores normalized drag after frame edits` against fresh `measureArea(...)` across missing frames, zero direction, and restore.

- satisfied: false

# src/services/AutoMoviePhysicsFluidDrag.ts#AutoMoviePhysicsFluidDrag.normalizeLinks

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Open proof for Physics on this revision. Compare already-normalized and missing-area inputs through the force reader. Count avoided geometry measurements and check the restored report after undo.

`@automovie/physics` owns normalizing a whole-body measured drag (`drag.coefficient * drag.area`) along its measurement direction onto per-link `flow.drag` multipliers (`own = (coefficient * area) / shown`) while preserving existing `lift` and `settles` fields and forwarding every measurement finding in order through optional `props.report` (`src/services/AutoMoviePhysicsFluidDrag.ts#normalizeLinks`, delegating to `src/internal/fluid-drag/normalizeLinksDrag.ts`). Every computed multiplier traces directly to caller `drag`, `links`, and `frames`, returning `links` unchanged by reference when `drag === null`, when `coefficient < 0` or `area <= 0`, when `out` is omitted for a non-spherical body, when `measureLinksDragArea` fails or returns `<= 0`, or when `own` overflows binary64. It serves single spheres without direction, arbitrary multi-link bodies along any axis (matching both `+out` and `-out`), and dimensionless length rescalings without subject-specific branches. Full unit file `src/services/AutoMoviePhysicsFluidDrag.test.ts` passed (`10/10`).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied in `normalizeLinksDrag.ts` (`10/10` passed): returns `links` unchanged with 0 allocations and 0 area measurement when `drag === null`, `coefficient < 0`, `area <= 0`, or non-sphere omits `out`; calls `measureLinksDragArea` once with `flow: { drag: 1 }` (`reads === count` at `N = 8, 16`), forwards errors/warnings only when `props.report` is provided, checks `!measured.success || measured.value <= 0` and `overflowsBinary64(own)` before scaling, and preserves solid-less links by reference.
- Physical response: Reviewed and applied; closed-form scalar normalization with 0 simulation starts.
- Coupling: Reviewed and inapplicable; 0 coupled groups.
- Collision pruning: Reviewed and inapplicable; 0 collision pairs or broadphase visits.
- Continuous clearance: Reviewed and inapplicable; static rest-pose parameter scaling.
- Contact and convergence: Reviewed and inapplicable; 0 solver rounds.
- Approximation: Reviewed and applied; exact linear ratio `(coefficient * area) / shown`, keeping normalized `flow.drag` dimensionless within `1e-9` under `sL = 2.5` rescaling and refusing partial normalization or binary64 overflow cleanly.
- Total cost: Reviewed and applied (`10/10` passed): O(1) with 0 allocations on early exits, and one linear `O(L + S)` `measureLinksDragArea` pass (`reads === count` guarded at `N = 8, 16`) plus one `links.map` on valid normalization.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`normalizeLinks` computes `shown` once via `measureLinksDragArea` with unit drag (`{ drag: 1 }`) and applies the resulting scalar `own` across all solid-bearing links in a single pass, sharing unchanged links (or the entire `links` array on early exit) by reference with zero global caches. `src/services/AutoMoviePhysicsFluidDrag.test.ts` (`10/10`) verifies `reports failed projections in order and restores normalized drag after frame edits` against fresh `measureArea(...)` and initial normalized links.

- satisfied: false

# src/services/AutoMoviePhysicsFluidDrag.ts#AutoMoviePhysicsFluidDrag.INormalizeProps.report

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Open proof for Physics on this revision. Capture the callback order when one link yields several findings and a second yields none. Compare the producer’s errors and warnings with the consumer’s report.

`@automovie/physics` defines `INormalizeProps.report(finding) -> void` as the optional caller-supplied callback receiving every `measureLinksDragArea` error and warning in declared order during `AutoMoviePhysicsFluidDrag.normalizeLinks` (`src/services/AutoMoviePhysicsFluidDrag.ts` line 57, invoked in `src/internal/fluid-drag/normalizeLinksDrag.ts` lines 33-36). Forwarding findings through `report` keeps `normalizeLinks`'s non-throwing `readonly IAutoMovieRigLink[]` return signature intact while ensuring missing-frame `reference` and invalid-direction `range` diagnostics reach callers without subject-specific branches. Full unit file `src/services/AutoMoviePhysicsFluidDrag.test.ts` passed (`10/10`).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied in `normalizeLinksDrag.ts` (`10/10` passed): invoked 0 times when `props.report` is omitted or when `measureLinksDragArea` succeeds cleanly without warnings, and invoked once per emitted error/warning in exact measurement order when measurement fails (`findings` deep-equals `fresh.errors` for both missing-frame `["reference", "reference"]` and zero-direction `["range"]`).
- Physical response: Reviewed and inapplicable; diagnostic callback with 0 simulation starts.
- Coupling: Reviewed and inapplicable; 0 coupled groups.
- Collision pruning: Reviewed and inapplicable; 0 collision pairs or broadphase visits.
- Continuous clearance: Reviewed and inapplicable; static rest-pose finding dispatch.
- Contact and convergence: Reviewed and inapplicable; 0 solver rounds.
- Approximation: Reviewed and inapplicable; forwards exact finding records produced by `measureLinksDragArea`.
- Total cost: Reviewed and applied (`10/10` passed): O(F) direct forwarding over `measured.errors` and `measured.warnings` with zero wrapper copies or array allocations (`0` calls on clean normalization).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`INormalizeProps.report` receives the exact finding objects created by the single `measureLinksDragArea` call inside `normalizeLinks` without duplicating validation or retaining global state, and `src/services/AutoMoviePhysicsFluidDrag.test.ts` (`10/10`) verifies `reports failed projections in order and restores normalized drag after frame edits` (`findings` matches `fresh.errors` across missing frames, invalid direction, and clean restore).

- satisfied: false
