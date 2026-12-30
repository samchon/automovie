# src/services/AutoMoviePhysicsLooseHanding.ts#AutoMoviePhysicsLooseHanding.hand

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The reported outcomes apply only to earlier implementations. Physics lacks independent review and current consumer results. Check transfer at a shared knot with coincident impulses. Compare the restarted motion, velocity and findings with uninterrupted motion, including empty handoffs.

Requested result: sanitized `AutoMoviePhysicsLooseSimulation.IState` keeping `places`, `speeds`, `rest`, and only the valid cut-mesh prefix of `memory` (retaining active cut progress only when `continues === true`), dropping request-local contact/hold memory and reporting corrupt mesh headers as `"conflict"` findings in `IAutoMovieStagingResult`, owned by Physics (`AutoMoviePhysicsLooseHanding.hand` delegating to `src/internal/loose-simulation/handLoose.ts`).

The operation depends solely on `state` and `continues` with no subject-specific branches, static geometry queries, or kinematics scheduling, serving any handoff between loose-simulation requests. Full unit file `src/services/AutoMoviePhysicsLooseHanding.test.ts` passed (`5/5`).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Skips `unpackMesh` entirely when `loose === null`, `memory.length === 0`, or `places.length !== speeds.length` (rigid roots and link states), verified in `src/services/AutoMoviePhysicsLooseHanding.test.ts` (`5/5` passed).
- Physical response: Reviewed and inapplicable. Pure state-serialization sanitization with zero simulation starts.
- Coupling: Reviewed and inapplicable. Sanitizes one part's state independently of other parts.
- Collision pruning: Reviewed and inapplicable. No collision pairs or spatial queries exist.
- Continuous clearance: Reviewed and inapplicable. No motion interval or clearance proof is performed.
- Contact and convergence: Reviewed and inapplicable. Single-pass validation and serialization with zero solver rounds.
- Approximation: Reviewed and inapplicable. Exact preservation of `places`, `speeds`, `rest`, and cut-mesh topology (`counts`, `cells`, `parents`, `points`, `weights`, plus `sides`/`laid`/`parted` when `continues === true`); corrupt headers emit `"conflict"` findings and fall back cleanly to empty memory.
- Total cost: Reviewed and applied in `handLoose.ts` (`5/5` passed in `src/services/AutoMoviePhysicsLooseHanding.test.ts`): returns `new Float64Array(0)` when `mesh === null`, slices the validated prefix `memory.slice(0, 1 + memory[0]!)` directly when `continues === true` (skipping `writeMesh` re-serialization), and calls `writeMesh` only when stripping active cut progress on `continues === false`, meeting the `O(|memory|)` linear bound.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Direct calculation is justified because `handLoose` runs once at a handoff boundary between two requests and strips request-local memory so stale touches and holds are never reused across unrelated requests.

When `continues === true`, the validated mesh prefix is sliced directly without re-encoding (`handLoose.ts`). No global caches exist, and `src/services/AutoMoviePhysicsLooseHanding.test.ts` (`5/5`) verifies `rejects an edited mesh index and restores both handoff modes without stale findings` against fresh `hand(...)` across both `continues` modes.

- satisfied: false
