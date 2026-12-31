# src/services/AutoMoviePhysicsEffect.ts#AutoMoviePhysicsEffect.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Physics owns the position, velocity, turn, appearance and live count of a compiled stream. Compiler admits cues, snapshots the recipe and forwards diagnostics through `../compiler/src/internal/effect-runtime/presentation.ts`. The reader receives only the stream and an optional callback for an unrepresentable emission index. `src/services/AutoMoviePhysicsEffect.test.ts` asks the same operation for a wind-driven cloud and a falling spray. The first moves one metre horizontally in one second at constant height. The second drops half a metre in a quarter second under 16 m/s² and leaves a stain at floor height. The effect suites under `../compiler/src/internal/effect-runtime/` check the consumer. No run of either covers the current revision, and nobody else has reviewed it. Retained stains, expiry ties and the order of diagnostics under another draw limit are not yet repeated through Compiler.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: reviewed and applied. `src/internal/effect-runtime/prepareEffectSample.ts` rejects times outside the cue before expanding any particles. For 8 and 16 births the public tests observe zero draws outside the cue, two inside and 6 or 14 omitted. The Compiler expansion tests check shuffled seeks and the exact birth tick.
- Physical response: reviewed and applied. `prepareEffectParticleState.ts` uses the seeded launch velocity, wind, gravity and `AutoMoviePhysicsBallistic.landingTime`. The prescribed trajectory ends at the first floor hit or lifetime. A retained stain stays at its landing pose. The drift and fall cases require zero simulation starts.
- Coupling: reviewed and inapplicable. Each particle responds only to its own initial state and the fixed floor. There are zero reacting groups. The draw limit changes visibility alone.
- Collision pruning: reviewed and inapplicable. There are no shape pairs, hierarchy visits, narrowphase or winding tests. One scalar height equation locates the floor crossing.
- Continuous clearance: reviewed and applied to the floor event. The ballistic root covers the entire flight between reads. `landingRange` permits counting a whole suffix only when every possible landing precedes the shortest lifetime. A possible tie retains the individual lifetime comparison. The Compiler tests check fast downward flight, equality, mixed expiry and a non-retaining floor.
- Contact and convergence: reviewed and inapplicable to an iterative solve. Zero rounds are needed. At the declared floor a particle is removed or rests with zero velocity. The spray and tumble controls check this event.
- Approximation: reviewed and applied without a fitted curve. Reads use the declared clock, including off-step cue endpoints. `prepareEffectLiveCount.ts` checks the rounded age on adjacent seconds and uses direct comparisons for negative births and blocks outside the storage budget. The live-count tests compare boundary times and shuffled seeks.
- Total cost: reviewed and applied. In `../compiler/src/internal/effect-runtime/prepareEffectSample.test.ts`, 12 seeks among 128 and 256 births with and without a floor match the first particle and remaining live count from full expansion. The limited reader performs at most 144 turbulence word reads and at most births plus 36 budget reads. It emits 12 particle objects while full expansion emits more than one at every seek. For a persistent or entirely expired prefix the two sizes require equal positive counts of at most 24 trigonometric word reads with budget two. Each reader owns one state and count closure. Only requested blocks of 64 entries acquire storage up to 65,536 retained indices per table. The late-read test crosses that limit and compares with fresh readers. Releasing the reader releases those tables. These numbers are what the cases ask for. They were not run on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`prepareEffectSample` binds the clock, ballistic range, state, live counter and interpolation laws once. Indexed draws and expiry blocks are request results accumulated on demand. Reads never construct another reader. The public tests observe no further bounds reads across 8 and 16 reversed seeks. A fresh falling reader gives the same quarter-second sample. In `../compiler/src/internal/effect-runtime/motionBindings.test.ts`, the stateless and installed routes read three cue tables and three recipe snapshots across the original request, edit and undo. The first reader remains unchanged when the source is edited. The restored batch and ordered cue findings match the original, including the missing zone and duplicate identifier. A repaired duration still returns its finding and a usable reader. A run of these controls on the current revision is missing. No global state, pose query or collision hierarchy is involved.

- satisfied: true
