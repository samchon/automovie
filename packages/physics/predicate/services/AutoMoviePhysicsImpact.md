# src/services/AutoMoviePhysicsImpact.ts#AutoMoviePhysicsImpact.resolve

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The reported outcomes apply only to earlier implementations. Physics lacks independent review and current consumer results. Compare separating, supported and simultaneous contacts with independent momentum and energy balances. Record connected groups, active rows, residuals, exhausted rounds and findings through the rigid-body consumer.

Requested result: post-impact body root velocities and joint freedom rates (`bodies`), per-touch impulses, closing speeds, post-impact slips, contact kinds, effective masses, and contact durations (`touches`), join impulses (`joins`), energy loss (`lost`), and findings in `IAutoMovieStagingResult<IImpact, IImpact>`, owned by Physics (`AutoMoviePhysicsImpact.resolve` delegating to `src/internal/impact/resolveImpact.ts`).

Every computation traces to `bodies`, `touches`, `joins`, and `pushes` at one instant with no time stepping, no static geometry queries, no kinematics scheduling, and no subject-specific branches. One general articulated rigid-body impulse solver handles all rigid bodies, joints, joint bounds, bilateral joins, and frictional contacts together. Verified across `64/64` impact unit tests (`AutoMoviePhysicsImpact.test.ts` `30/30`, `pushTogether.test.ts` `4/4`, `factorSymmetric.test.ts` `12/12`, `stepTogether.test.ts` `4/4`, `composeImpactSystem.test.ts` `4/4`, `groupImpactRows.test.ts` `1/1`, `readResponse.test.ts` `9/9`).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Marks only bodies referenced by active pushes, responsive touches, or joins (`asked` bitmask) and skips `prepareImpactBody` for untouched or fully immovable bodies (`root !== "answers"` and all freedoms `"stiff"`); solves `solveSymmetric(one.mass, one.push)` once per affected body after accumulating all row pushes.
- Physical response: Reviewed and applied. Excludes prescribed roots (`root === "keeps"`), stiff freedoms (`state === "stiff"`), and non-answering touch sides (`answers === false`) from unknown velocities, keeps non-responsive or separating touches untouched with zero impulse, and solves instantaneous impulses in velocity space with zero time-stepping simulation starts.
- Coupling: Reviewed and applied. Partitions bodies and rows into independent connected components via `groupImpactRows` (`Sets.labelDisjointSet`) before forming inverse-mass matrices or running contact rounds, so uncoupled groups solve separately in `O(sum g_i^3)` rather than one global system.
- Collision pruning: Reviewed and inapplicable. Receives pre-identified contact points and normals from the caller and performs no broadphase, narrowphase, or winding queries.
- Continuous clearance: Reviewed and inapplicable. Resolves an instantaneous impact at one second with no swept clearance interval.
- Contact and convergence: Reviewed and applied. Uses single-contact direct `solveTouch` when `aims.length === 1`, hybrid Alart-Curnier semismooth Newton (`stepTogether`) with backtracking, Tikhonov regularization, Gauss-Seidel backoff, and Painleve stall escape in `pushTogether` up to `STEPS = 32` per round and `ROUNDS = 10` simultaneous-impact rounds (`resolveRounds`), projects final impulses onto the non-tensile normal and Coulomb friction cones, preserves linear/angular momentum and non-increasing material energy, and emits `"undecided"` findings whenever remaining approach exceeds `ENDED = 1e-3` or normalized post-projection residual exceeds `STILL = 2^-30`.
- Approximation: Reviewed and inapplicable. Solves the exact linearized articulated mass matrix and Coulomb-cone complementarity conditions at the impact instant with no surrogate curve fit; material restitution/friction defaults and zero-normal fallback directions emit explicit findings.
- Total cost: Reviewed and applied (`64/64` impact tests passed): computes `origin` scalarly with overflow fallback to `V.mean` only on extreme coordinates (`finitePoints === 0` at `N = 8, 16`), uses O(N) branch-induced parent trees (`buildMovementParents`), O(L + F) difference-array unknown-mass detection in `prepareImpactBody.ts`, single-pass join packing into pre-sized `goals`, O(1) non-pivoted join-conflict pruning, connected-component grouping, reusable Newton workspace (`rows`, `matrix`, `right`, `both`, `coupled`) in `stepTogether.ts`, and in-place `move(..., outSpeeds)` / state buffer reuse with simultaneous friction initialization and velocity-change scaling in `pushTogether.ts` (catching opposing closing walls across `0` and `+/- 2^31` and passing the 4-corner symmetric friction sweep).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Direct one-shot solve with internal per-request preparation is justified because each impact instant has its own pose, velocities, and active touch/join set.

Within one request, each affected body prepares and factors its articulated mass matrix once in `prepareImpactBody` before group row assembly, join projection, and contact rounds, reuses the `stepTogether` Newton workspace and `pushTogether` state buffers across rounds, and solves `M * change = push` once per body at the end, with no global cache. Verified across `64/64` impact unit tests, including `matches fresh impulses and findings after contact edits and undo` and `uses a point list only on overflow for %i pushes and restores the same motion` at `N = 8, 16`.

- satisfied: false

# src/services/AutoMoviePhysicsImpact.ts#AutoMoviePhysicsImpact.respond

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Open proof for Physics on this revision. Check precedence between the material pair and an explicit statement in both orders. Compare the friction and restitution passed into the impulse solve and its diagnostics.

Requested result: pair contact response (`friction`, `sliding`, `restitution`, `stated`, `compliance`, `pressed`) and missing/conflict/floor findings in `IAutoMovieStagingResult<IResponse, IResponse>`, owned by Physics (`AutoMoviePhysicsImpact.respond` delegating to `src/internal/impact/readResponse.ts`).

The response derives solely from `pair.a`, `pair.b`, and optional author-stated `friction` and `rebound`, reusing `src/internal/loose-simulation/readMaterialResponse.ts` and `readSoftness.ts` (split from `readLooseRule.ts` for TS12028) without subject-specific branches, geometry queries, or kinematics scheduling. Verified across full `readResponse.test.ts` (`9/9`) and `AutoMoviePhysicsImpact.test.ts` (`30/30`) (`readLooseRule` `7/7`).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied in `readResponse.ts` and `readLooseRule.ts` (`readResponse` `9/9` and `AutoMoviePhysicsImpact` `30/30`): calls lightweight `readMaterialResponse(a, b, ...)` directly instead of synthesizing an `IContact` array and calling full `readLooseRule`, eliminating discarded `prepareLayers`, `prepareSides`, and `readDampingRatio` solver-setup work (reducing stated-rebound measured-force reads from `1` to `0`).
- Physical response: Reviewed and inapplicable. Pure material-parameter lookup with zero simulation starts.
- Coupling: Reviewed and inapplicable. Evaluates one material pair independently of any body graph.
- Collision pruning: Reviewed and inapplicable. No collision pairs or spatial queries exist.
- Continuous clearance: Reviewed and inapplicable. No motion interval or clearance bound is checked.
- Contact and convergence: Reviewed and inapplicable. Closed-form rule lookup with zero solver rounds; reports the linear-dashpot `1/32` restitution floor and dual-layered `pressed` limitation explicitly via findings.
- Approximation: Reviewed and inapplicable. Exact pair-precedence and arithmetic-mean combination of material properties; assumptions and conflicts emit explicit findings.
- Total cost: Reviewed and applied: evaluates material pair precedence and findings via `readMaterialResponse` in O(1) without constructing `IContact`/`IPart` wrappers, `prepareLayers`, `prepareSides`, or `readDampingRatio` (verified in `readResponse.test.ts` `9/9` and `AutoMoviePhysicsImpact.test.ts` `30/30`).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Direct calculation is justified because `respond` resolves one pair's contact parameters without persistent spatial structures, and calling `readMaterialResponse` directly shares the material-precedence policy with `readLooseRule` without paying discarded layer or damping preparation, with no global cache. Verified across full `readResponse.test.ts` (`9/9` including edited rule restoration) and `AutoMoviePhysicsImpact.test.ts` (`30/30`).

- satisfied: false

# src/services/AutoMoviePhysicsImpact.ts#AutoMoviePhysicsImpact.weigh

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Open proof for Physics on this revision. Trace a massless link and a compound body through inertia estimation to the effective contact mass. Compare changed and restored material inputs with a fresh result and report.

Requested result: link mass properties (`IAutoMovieRigMass`) in the link's own axes, returning `link.mass` verbatim when stated or assuming water-density solid mass and an enclosing-sphere inertia tensor via `src/internal/influence/assumeLinkMass.ts`, owned by Physics (`AutoMoviePhysicsImpact.weigh`).

All work traces directly to `link.mass` and `link.solids` with no subject-specific branches, static geometry queries, or kinematics scheduling. Verified across `AutoMoviePhysicsMassAssuming.test.ts` (`7/7`) and full `AutoMoviePhysicsImpact.test.ts` (`30/30`).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied in `assumeLinkMass.ts`, `readSolidSphere.ts`, and `measureSolid.ts` (`AutoMoviePhysicsMassAssuming.test.ts` `7/7`, `AutoMoviePhysicsImpact.test.ts` `30/30`): returns `link.mass` directly with 0 solid reads when stated, and on the assumed-mass path accumulates bounding spheres, centre sum, and `measureSolid(solid, false).volume` in a single pass over `solids` with scalar rotated `mesh`/`hull` sphere bounds (0 `Float64Array` allocations on meshes, 0 extra beyond Geometry on hulls, and 0 `flatMap` allocations on `!centre` hulls).
- Physical response: Reviewed and inapplicable. Static mass-property derivation with zero simulation starts.
- Coupling: Reviewed and inapplicable. Evaluates one link independently of other links or bodies.
- Collision pruning: Reviewed and inapplicable. No collision pairs or spatial queries exist.
- Continuous clearance: Reviewed and inapplicable. Static rest-frame solid bounds and volume with no swept clearance interval.
- Contact and convergence: Reviewed and inapplicable. Direct closed-form volume and enclosing-sphere inertia calculation with zero solver rounds.
- Approximation: Reviewed and applied. Explicitly approximates unstated link mass as water-density volume (`1000 * volume`, or `1 kg` when volume is `0`) and inertia as a uniform solid sphere `(2/5) m r^2` enclosing all solid bounding spheres around the mean of their centres, matching dimensional scaling `sL^3` for mass and `sL^5` for moments.
- Total cost: Reviewed and applied in `assumeLinkMass.ts`, `readSolidSphere.ts`, and `measureSolid.ts`: single-pass solid scan, scalar radius loop without `Math.max` spread, scalar rotated `mesh`/`hull` bounds with 0 `Float64Array` allocations on meshes and analytic primitives, and zero `!centre` `flatMap` allocations (verified in `AutoMoviePhysicsMassAssuming.test.ts` `7/7` and `AutoMoviePhysicsImpact.test.ts` `30/30`).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Direct calculation is justified because `weigh` is a one-shot query on one link returning `link.mass` directly when present or computing water-density mass in one pass via shared `assumeLinkMass`, with no global cache. Verified across full `AutoMoviePhysicsImpact.test.ts` (`30/30`) and shared `AutoMoviePhysicsMassAssuming.test.ts` (`7/7` verifying edit and restore parity against fresh mass computation).

- satisfied: false
