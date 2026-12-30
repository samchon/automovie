# src/services/AutoMoviePhysicsMassAssuming.ts#AutoMoviePhysicsMassAssuming.assume

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The reported outcomes apply only to earlier implementations. Physics lacks independent review and current consumer results. Compare material-derived and fallback mass with the values used by flight and impact, including empty and partially valid solids. Count all geometry reads and ordered assumptions.

Requested result: assumed rigid-link mass properties (`IAutoMovieRigMass`: water-density mass or `1 kg` when solids bound no volume, mean bounding-sphere centre, and enclosing solid-sphere inertia tensor `(2/5) m r^2`) for a link whose mass was not stated, owned by Physics (`AutoMoviePhysicsMassAssuming.assume` delegating to `src/internal/influence/assumeLinkMass.ts`, `readSolidSphere.ts`, and `measureSolid.ts`).

The calculation depends solely on `props.solids` (ignoring `"terrain"` solids and returning zero mass/inertia for empty solid lists), sharing the exact helper used by `AutoMoviePhysicsImpact.weigh` so balance checks and simulations agree without subject-specific branches, static geometry ownership leaks, or kinematics scheduling. Full unit file `src/services/AutoMoviePhysicsMassAssuming.test.ts` passed (`7/7`).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied in `assumeLinkMass.ts`, `readSolidSphere.ts`, and `measureSolid.ts` (`7/7` passed in `src/services/AutoMoviePhysicsMassAssuming.test.ts`): skips `"terrain"` solids cleanly, accumulates bounding spheres, centre sum, and `measureSolid(solid, false).volume` in a single pass over `solids` (`reads === 1` per solid at `8/16`), skips `Float64Array(FRAME)` allocation on analytic primitives and rotated `mesh`/`hull` solids, skips intermediate `flatMap` triangle arrays when `measureSolid` needs volume only (`!centre`), and computes enclosing `radius` in a scalar loop without `Math.max` spread.
- Physical response: Reviewed and inapplicable. Static assumed mass-property derivation with zero simulation starts.
- Coupling: Reviewed and inapplicable. Evaluates one link independently of other links or bodies.
- Collision pruning: Reviewed and inapplicable. No collision pairs or spatial queries exist.
- Continuous clearance: Reviewed and inapplicable. Static rest-frame solid bounds and volume with no swept clearance interval.
- Contact and convergence: Reviewed and inapplicable. Direct closed-form volume and enclosing-sphere inertia calculation with zero solver rounds.
- Approximation: Reviewed and applied. Explicitly approximates unstated link mass as water-density volume (`1000 * volume`, or `1 kg` when volume is `0`) and inertia as an isotropic enclosing solid sphere `(2/5) m r^2`, rescaling by `sL^3` for mass and `sL^5` for inertia (or `sL^2` on `1 kg` fallback) as verified in `src/services/AutoMoviePhysicsMassAssuming.test.ts` (`7/7` passed); callers emit the `"missing"` finding.
- Total cost: Reviewed and applied in `assumeLinkMass.ts`, `readSolidSphere.ts`, and `measureSolid.ts` (`7/7` passed): eliminates the second solid pass, `[0, 1, 2].map` reductions, `Math.max(...spheres.map(...))` stack spread, `Float64Array(FRAME)` and `flatMap` allocations in `readSolidSphere`, and `!centre` hull `flatMap` array allocations in `measureSolid`. `AutoMoviePhysicsMassAssuming.test.ts` guards `0` `Float64Array` allocations on rotated closed `mesh`, `0` extra `Float64Array` allocations beyond Geometry's `readPhysicalShapeHull` on rotated `hull`, and single-pass solid reads at `8/16`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Direct calculation is justified because `assume` is a one-shot derivation for one link without persistent query state, and delegating to shared `assumeLinkMass` prevents duplicate mass-assumption logic between `AutoMoviePhysicsMassAssuming` and `AutoMoviePhysicsImpact.weigh` while traversing `solids` once.

No global caches exist, and `src/services/AutoMoviePhysicsMassAssuming.test.ts` (`7/7`) verifies `recomputes inertia after a solid edit and restores the original mass distribution` against fresh `assume(...)` and `reads each solid once for both volume and reach` at `8/16`.

- satisfied: false
