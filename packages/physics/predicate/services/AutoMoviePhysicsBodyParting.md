# src/services/AutoMoviePhysicsBodyParting.ts#AutoMoviePhysicsBodyParting.part

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/parting/partBody.ts:19` reads the movement, mass and inertia of a whole and of its pieces. No kind of body is named.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Rigid-body velocity, momentum and moment transfer (`partBody.ts:25-60`) cite no work, and `SHARE = 1/1000` (`partBody.ts:16`) is stated as a guess. Repair: cite the transfer laws and take the tolerance from the request.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

No module state. Pieces are summed, so their order changes the sums only by rounding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`partBody.ts:62`, `:73` and `:78` use the built-in `SHARE` as the tolerance instead of one from the request, and `NaN` values make all three comparisons false, so broken pieces are reported as matching. Repair: take the tolerance from the caller and tell non-finite input.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/services/AutoMoviePhysicsBodyParting.test.ts` has two cases, with no unit rescaling, no tilted axes and no non-finite piece. Repair: add them. `unit (physics)` passed 901/901 on CI `d7d2963f66` (`160182091372`); no test was run for this statement.

- satisfied: false
