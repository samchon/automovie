# src/services/AutoMoviePhysicsEffect.ts#AutoMoviePhysicsEffect.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepare` forwards the caller's compiled effect, optional unrepresentable-particle callback and fixed recipe/seed/bounds to `src/internal/effect-runtime/prepareEffectSample.ts#prepareEffectSample`. It returns an `IReader` computing a sample at any absolute time in any order, with `capacity` equal to the declared particle budget or burst plus regular count. Physics owns deterministic particle birth, ballistic motion and appearance sampling; all data comes from the compiled effect and no branch names a subject.

The reader evaluates a closed effect recipe; it constructs no animation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Preparation derives live-count windows, particle lifetime/spawn tables and ballistic landing ranges once; a time read samples only particles alive in the requested window, and without retention stain rules samples only a limited palette. Unrepresentable indices call the callback once and are clamped/filtered.
- Animation separation: Reviewed and applied. Particles follow deterministic closed-form ballistic motion from the compiled recipe; no dynamics simulation step starts, no authored pose is overridden and no supplied curve, timing or attachment is mutated on any path.
- Relative-frame coupling: Reviewed and inapplicable. Particles move in the effect's supplied world/emitter frame without reacting bodies or re-simulating a carrier; each particle is independent and no coupling group exists.
- Clearance pruning: Reviewed and inapplicable. Effects query no collision pairs, boxes, triangles or winding.
- Continuous clearance: Reviewed and applied to floor landing events. `landingRange` bounds landing times over the lifetime using ballistic velocity bounds; a whole persisted suffix can be counted without per-sample landing checks only when every possible landing precedes the shortest lifetime, and no retained stain forms only when no landing precedes the longest lifetime.
- Geometric refinement: Reviewed and inapplicable. No bisection/root refinement runs; ballistic landing ranges are algebraic interval bounds.
- Approximation: Reviewed and applied. Reads use the declared clock and step snapping; off-step cue endpoints are sampled from exact domain evaluation, live-count checks rounded age on adjacent seconds with direct boundary comparison, and interpolation uses declared keyframe lerp. Landing persistence uses conservative min/max ranges of velocity spread and gravity.
- Total cost: Reviewed and applied. Preparation reads each recipe table once; a read bounds turbulence word reads (at most 144) and live particle objects to capacity, while full expansion can emit far more objects. Shared drawn descriptors are reused for constant size/opacity/no-turn particles, and a bounded map caches per-particle appearance.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The reader snapshots the compiled effect parameters, emission tables, per-particle particle states and drawn-descriptor cache at preparation; each read at any time uses those immutable tables without time history, so arbitrary order gives identical samples. Prepared state is owned by the returned reader and released with it; no global cache exists.

- satisfied: true
