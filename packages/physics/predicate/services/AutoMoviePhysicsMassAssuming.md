# src/services/AutoMoviePhysicsMassAssuming.ts#AutoMoviePhysicsMassAssuming.assume

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The path is `assume` to `src/internal/influence/assumeLinkMass.ts` and `assumeMass.ts`. The only input is the link's solids. Water and an even ball are physical stand-ins, not kinds of object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

`assumeLinkMass.ts` cites Goldstein, Poole and Safko (3rd ed., ch. 5) for the solid-sphere moment `I = (2/5) m r²` and `WATER.ts` cites NIST / ISO 3696 for `1000 kg/m³`, but the `1 kg` fallback when solids bound no volume (`assumeMass.ts:12`) still has no physical origin and does not rescale with length. Repair: give the fallback an origin or refuse instead.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

A pure function of the solids, with no module state.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`src/services/AutoMoviePhysicsMassAssuming.ts:26-28` returns a bare mass. Both guesses are untold here, and `:18-22` leaves it to every caller to tell them. Repair: return the mass with a finding that names what was assumed.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/services/AutoMoviePhysicsMassAssuming.test.ts` covers spheres, boxes, capsules, closed meshes, length-unit rescaling, and zero-volume open meshes, verified in targeted local Vitest (`36/36` across 27 files in `3.09 s`). Lack of findings on the bare mass signature is recorded under integrity.

- satisfied: true
