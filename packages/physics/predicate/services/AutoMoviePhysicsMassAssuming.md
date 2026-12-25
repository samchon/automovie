# src/services/AutoMoviePhysicsMassAssuming.ts#AutoMoviePhysicsMassAssuming.assume

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The path is `assume` to `src/internal/influence/assumeLinkMass.ts` and `assumeMass.ts`. The only input is the link's solids. Water and an even ball are physical stand-ins, not kinds of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

No work is cited for the two guesses, 1 kg when the solids bound no volume (`assumeMass.ts:12`) and the ball's `2/5` (`assumeLinkMass.ts:10`), and 1 kg has no origin and does not rescale with the request's lengths. `WATER = 1000 kg/m³` (`WATER.ts:2`) names a unit but no work. Repair: cite the inertia of a solid sphere and give the 1 kg fallback an origin, or refuse instead.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

A pure function of the solids, with no module state.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`src/services/AutoMoviePhysicsMassAssuming.ts:26-28` returns a bare mass. Both guesses are untold here, and `:18-22` leaves it to every caller to tell them. Repair: return the mass with a finding that names what was assumed.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/services/AutoMoviePhysicsMassAssuming.test.ts` has three cases, all with spheres. No box, capsule or mesh solids, no unit rescaling and no case without volume in another regime. Repair: add them. `unit (physics)` passed 901/901 on CI `d7d2963f66` (`160182091372`); no test was run for this statement.

- satisfied: false
