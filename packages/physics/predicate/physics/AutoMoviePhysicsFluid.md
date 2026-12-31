# src/physics/AutoMoviePhysicsFluid.ts#AutoMoviePhysicsFluid.initial

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`initial(domain)` asks `src/internal/fluid-solver/simulateFluidDomain.ts` for step 0 and returns the authored depths, faces at rest, the volume of the depths and three empty ledgers. Every field comes from `domain.id`, `domain.grid`, `domain.depth` or the fixed clock, so any admitted basin is read alike and no branch knows a particular one. Geometry owns the shape of the basin and Kinematics the schedule.

The result is the state that the solver of Physics starts from, so it belongs here, and each of its fields is copied, summed or zero as that state requires. The static mode of `AutoMoviePhysicsFluid.prepare` takes its state from the same function and step.

`src/physics/AutoMoviePhysicsFluid.test.ts#restores the exact initial volume and resting faces around a solid cell after a seek` checks a nonuniform basin with one solid cell against a half cubic metre of water and the complete replay state at zero. The focused case passed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. At step 0 `simulateFluidDomain` returns before it makes a replay, so no solver buffer exists and no step runs. "reads initial arrays directly and retains only the reachable clock without emitters" in `src/physics/AutoMoviePhysicsFluid.test.ts` states zero `Float64Array` constructions for `initial` and a positive count for a later step.
- Physical response: Reviewed and applied. The state at rest is authored, so nothing is simulated.
- Coupling: Reviewed and inapplicable. One domain is read and nothing reacts.
- Collision pruning: Reviewed and inapplicable. There are no candidate pairs.
- Continuous clearance: Reviewed and inapplicable. One instant is read.
- Contact and convergence: Reviewed and inapplicable. There are no solver rounds.
- Approximation: Reviewed and not used. Depths are copied exactly, and the volume is one binary64 sum in the order of the cells by `measureFluidVolume.ts`, which `replay` shares.
- Total cost: Reviewed and applied. For `n` cells and `f` faces the call copies `n` depths, sums them once and fills `f` zeros. Binding `replay` for the same step would make `2n + 2f` numbers for its working and kept states before it copied the answer. These counts are read from the source, and no case counts the visited cells of `initial` alone.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Direct calculation is justified, because one state is asked once and later steps belong to `replay` and `prepare`. The answer owns its arrays, nothing is retained and there is no cache, so a call after an edit or its undo reads the domain as it then is. An admitted domain has no finding at step 0.

"replays drops from their actual birth depths after seeks and domain edits" compares `initial` after an edit and its undo with a fresh `simulate`. The focused check passed.

- satisfied: true

# src/physics/AutoMoviePhysicsFluid.ts#AutoMoviePhysicsFluid.prepareDrops

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/fluid-features/prepareDropsAt.ts` gives the living drops at a second of the domain clock. A second before the begin or behind the last solvable step gives the drops of the nearest step and a `range` finding. Emitters, depths and the clock are the caller's, no branch knows a particular basin or emitter, and no display mesh is made.

The domain is copied when it is bound. Steps are solved on demand, so an edit of a live domain could otherwise mix old depths with new sources and beds. Passing a prepared feature to `prepareDrops` selects the domain snapshot that the feature already owns. Its drops still follow the domain clock. A static picture only owns step zero, so a later domain step starts its own emitter reader on demand.

Physics owns the dynamics of fluids and particles. The drops need the depths at their births and nothing else of the grid, so the operation solves the steps and keeps those depths alone. `AutoMoviePhysicsFluid.prepare`, which the Compiler asks, gives the state, the surface and the drops together with the same solver and emitter law, and keeps whole states for them. "drops alone follow the same fixed steps across seeks, before the begin and behind the last step" in `src/internal/fluid-features/prepareFluidFeature.test.ts` compares the two.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. A drop needs the depth of its emitter's cell at its birth and nothing else of the grid. `prepareEmitterDepths.ts` therefore advances one state and adds one number for each distinct emitter cell and step. The table needs no solver buffer at step 0, and without emitters no depth is kept. The checkpoint alternative binds the replay at preparation. The solver still updates every active cell, because each depth depends on its neighbours.
- Physical response: Reviewed and applied. Drops fly in closed form from the depth at their birth in `emitFluidDrops.ts`. The unknown depths need the shallow-water steps, which advance to the furthest requested step. Within the depth table each step runs at most once. When the clock exceeds the table budget an earlier seek can require replay from a checkpoint. A simulated feature and its `dropsAt` reader use the same `prepareFluidReader`, birth depths and emitters. A retained picture supplies its drops directly. A missing picture requires the reached step and the living drops, with no state copy or triangulation.
- Coupling: Reviewed and applied. Drops take depth from the fluid and give no momentum back, so there is one group for the fluid and one independent particle for each drop.
- Collision pruning: Reviewed and inapplicable. Drops meet no obstacle.
- Continuous clearance: Reviewed and inapplicable. Drops are decoration at one instant.
- Contact and convergence: Reviewed and inapplicable. The fixed steps are explicit and need no rounds.
- Approximation: Reviewed and not used. Every asked step is solved, no depth is interpolated, and a drop starts from the depth of the step that holds its birth.
- Total cost: Reviewed and applied. For `e` emitter cells, `n` cells, `f` faces and a furthest step `s`, the table takes at most `s` solver steps and keeps at most `e(s + 1)` numbers. Keeping whole states takes `(n + f + 4)(s + 1)`, which is always more, since `e` is at most `n`. A 6 by 4 basin with one emitter keeps 1 number for each step instead of 86. A read then costs one lookup for each living drop. Where the numbers of the whole clock exceed the 64 MiB of `STEP_HISTORY_BYTES`, `prepareFluidReader.ts` with its checkpoints and `prepareBirthDepths.ts` bound the memory and solve some steps again.

In `src/internal/fluid-features/prepareEmitterDepths.test.ts`, "keeps one depth for each distinct emitter cell and step where whole states keep every cell and face" counts the numbers that each further step adds, 2 for two emitter cells against 82 for the whole states, and "gives the depths of the whole states in any order and solves no step again" compares the values. "reuses evicted birth depth buffers for %i distinct emitter cells" counts the buffers under a clock that is too long for the table and expects none, with the same drops, under a short one. All three checks passed locally. The 82 numbers count depths and face velocities only. The four scalar fields of a full state are separate.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Emitters and their cells are bound once. Each step is solved at the first read that reaches it, and a backward seek or a repeated second solves none again within the table. `slotEmitterCells.ts` numbers the cells before the choice of storage. `prepareEmitterDepths.ts` passes the same slots to `prepareBirthDepths.ts` when the table would exceed the budget. `src/internal/fluid-features/prepareEmitterDepths.test.ts#indexes %i emitters once on either side of the depth budget` passed with eight and sixteen emitters at the exact limit and one step beyond. Each preparation read each column once. Fresh preparations doubled the reads. The table’s replay is released when the last reachable step or a stationary state is known. Each bound reader owns its copy and its table, so an edit asks for a new reader and an undo gives the depths of the first. There is no global cache.

Findings are made anew for each asked second from the step that was reached, so they do not depend on earlier reads.

`src/internal/fluid-features/prepareFluidFeature.ts` binds the shared path to the caller's history policy. Two independent preparations can retain two working grids and solve the same steps twice. The combined reader retains one replay, with no second depth table. Checkpoint eviction can still require earlier steps to be solved again. `packages/compiler/src/internal/effect-runtime/presentation.ts` already takes the complete frame, including drops, from one feature. The independent seek comparisons below predate sharing the reader. The combined path has no execution result.

"replays drops from their actual birth depths after seeks and domain edits" compares seeks, an edit and its undo with fresh readers, and edits the domain between two reads of one bound reader. "reuses evicted birth depth buffers for %i distinct emitter cells" reads drops through checkpoints and compares them with the table. Both checks passed locally, including eviction at 128 and 256 distinct cells.

- satisfied: true
