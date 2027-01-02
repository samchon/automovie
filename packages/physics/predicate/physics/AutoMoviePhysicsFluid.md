# src/physics/AutoMoviePhysicsFluid.ts#AutoMoviePhysicsFluid.initial

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`initial` forwards the authoritative fluid domain to `src/internal/fluid-solver/simulateFluidDomain.ts#simulateFluidDomain` at step zero. It returns the authored depths, faces at rest, the volume of the depths and three empty ledgers. Every field comes from `domain.id`, `domain.grid`, `domain.depth` and the fixed clock, so any admitted basin is read alike and no branch names a subject.

Physics owns the shallow-water state and its ledger initialization; Geometry owns the basin shape and Kinematics owns its schedule. The operation reads the initial state only and constructs no animation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. At step zero `simulateFluidDomain` returns before constructing a replay buffer, so no solver step runs and no working grids are allocated; only the initial depth and face arrays and volume sum are produced.
- Animation separation: Reviewed and applied. The authored rest state is copied directly; no dynamics simulation step starts, no pose or authored motion is overridden, and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and inapplicable. One domain is read and no other body or frame reacts.
- Clearance pruning: Reviewed and inapplicable. There are no candidate pairs or spatial queries.
- Continuous clearance: Reviewed and inapplicable. One instant is read.
- Geometric refinement: Reviewed and inapplicable. There are no refinement rounds.
- Approximation: Reviewed and inapplicable. Depths are copied exactly and the volume is one binary64 sum over cells in the order used by `src/internal/fluid-solver/measureFluidVolume.ts#measureFluidVolume`; no interpolation or fitting occurs.
- Total cost: Reviewed and applied. For n cells and f faces the call copies n depths, sums them once and fills f zeros; a replay binding for the same step would additionally allocate and copy working and retained states of size 2n + 2f before copying the answer.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Direct calculation is justified because one initial state is asked once; later steps belong to `replay` and `prepare`. The returned arrays are owned by the caller, nothing is retained and no cache exists, so an edited domain or its undo is read from its current values.

- satisfied: true

# src/physics/AutoMoviePhysicsFluid.ts#AutoMoviePhysicsFluid.prepareDrops

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareDrops` accepts either a domain or an already prepared feature. For a feature it returns its existing `dropsAt` reader; for a domain it binds `src/internal/fluid-features/prepareDropsAt.ts#prepareDropsAt`. The reader answers living drops at a domain-clock second, clamping seconds before the begin or behind the last solvable step to the nearest step and reporting a `range` finding. Emitters, depths and clock are the caller's; no branch names a basin or emitter.

Physics owns shallow-water dynamics and drop motion; Geometry owns basin shape and the caller owns the domain schedule. The operation prepares one non-animation drop reader and constructs no animation curves.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. A domain copy is made at binding so a later edit cannot mix source and bed data. Only the depth of each distinct emitter cell at each needed step is retained; without emitters no depth table is kept, and a supplied prepared feature reuses its existing domain snapshot, emitter history and solved steps.
- Animation separation: Reviewed and applied to the explicit non-animation fluid operation. The reader advances shallow-water steps only on demand for the requested domain clock; it runs no animation-generation simulation, overrides no authored pose, and mutates no supplied curve, timing or attachment on success or failure.
- Relative-frame coupling: Reviewed and applied. Drops take depth from the fluid and give no momentum back: one fluid group of one domain and one independent particle group for each living drop. No relative-frame carrier is re-simulated.
- Clearance pruning: Reviewed and inapplicable. Drops meet no solids, boxes, triangles or winding queries here.
- Continuous clearance: Reviewed and inapplicable. Drop positions are read at one instant and no surface pair clearance is asserted.
- Geometric refinement: Reviewed and inapplicable. The fluid uses explicit fixed steps; no bisection or root refinement runs in this reader.
- Approximation: Reviewed and applied. Every needed step is solved exactly to its fixed-step law; no depth is interpolated across steps, and a drop starts from the depth of the step holding its birth. Out-of-range seconds are clamped to the nearest solved step with a finding rather than extrapolated.
- Total cost: Reviewed and applied. For e emitter cells, n cells, f faces and furthest step s, the reader takes at most s solver steps and retains at most e(s+1) depths; retaining whole states would need (n+f+4)(s+1) numbers. A read performs one lookup per living drop. When the depth table budget is exceeded, checkpointed replay bounds memory and may repeat earlier steps; each step runs at most once within the retained table.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Emitters and their cells are bound once; `src/internal/fluid-features/prepareEmitterDepths.ts` and `prepareBirthDepths.ts` solve each needed step once and reuse its stored depth table on backward seeks and repeated seconds. When a clock exceeds the history budget, checkpoint preparation bounds memory and `prepareBirthDepths` reuses evicted buffers. A supplied prepared feature shares its existing reader and snapshot, while a domain input owns a copy so edits cannot change an already bound reader. Each bound reader owns its tables; there is no global cache, and findings are recomputed for each read from the reached step.

- satisfied: true
