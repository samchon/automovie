# src/services/AutoMoviePhysicsFluidDrag.ts#AutoMoviePhysicsFluidDrag.measureArea

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/fluid-drag/measureLinksDragArea.ts:36` reads link solids, frames, a direction and a flow. No kind of body is named.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

`src/internal/fluid-drag/measureLinksDragArea.ts:27-35` cites the standard quadratic drag law `F_D = ½ ρ v² C_D A` (Munson, Okiishi, Huebsch and Rothmayer, *Fundamentals of Fluid Mechanics*, 7th ed., ch. 9, eq. 9.21), evaluating links at `½ ρ v² = 1 Pa` so the drag force equals `C_D · A`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

No module-level cache. Links are summed, so their order changes the sum only by rounding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`measureLinksDragArea.ts:41` returns 0 for a zero or non-finite direction, `:54` skips a link without a frame, and `:59` keeps only the value of `prepareInfluence`, so its findings are thrown away. Repair: return the area with all findings.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/services/AutoMoviePhysicsFluidDrag.test.ts` now rescales area with length and tests zero/non-finite direction and missing link frames, but there are still no findings to verify and CI has not yet run on the current head. Repair: return findings and run CI.

- satisfied: false

# src/services/AutoMoviePhysicsFluidDrag.ts#AutoMoviePhysicsFluidDrag.normalizeLinks

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/fluid-drag/normalizeLinksDrag.ts:21` reads a whole drag (coefficient, area, direction), links and frames.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

The invariant is stated by the computation and its test: after scaling, the measured drag area of the links equals `coefficient * area` along the stated axis (`normalizeLinksDrag.ts:43`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

No module state. A new array is returned, or the given one.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`normalizeLinksDrag.ts:25-32`, `:35` and `:42` return the links unchanged for a broken drag, a missing direction or no shown area. The request is not met and nothing is told. Repair: return findings.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/services/AutoMoviePhysicsFluidDrag.test.ts` covers several directions and two link sets (`:53-85`), spheres and an open mesh (`:87-122`), a length rescaling (`:149-162`) and unchanged results for invalid drag (`:165-191`). There is no finding to verify; that lack is recorded under the integrity clause. `unit (physics)` passed 901/901 on CI `d7d2963f66` (`160182091372`); no test was run for this statement.

- satisfied: true
