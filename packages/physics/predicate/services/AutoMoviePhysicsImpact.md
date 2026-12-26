# src/services/AutoMoviePhysicsImpact.ts#AutoMoviePhysicsImpact.resolve

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/impact/resolveImpact.ts` and its helpers read bodies, links, joints, touches, pushes and joins. They know no action and no kind of body.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

RBDL, Featherstone, Smith et al. (2012), Anitescu and Potra (1997), Jean (1999), and Burden & Faires (9th ed., ch. 2) are cited; dimensionless `ROUNDS = 10` (`resolveRounds.ts`), `STEPS = 10` (`pushTogether.ts`, `solveTouch.ts`), `ENDED = 1e-3`, `LOCKED = 2^-40`, and unit-mass fallback `UNKNOWN = 1 kg` (`prepareImpactBody.ts`, reported via `"missing"`, mass-invariant against kinematic walls) document their origins, rescaling, and exhausted-budget outputs (`"undecided"` findings).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

No module-level cache or mutable state. The same request gives the same result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`resolveRounds.ts` reports any remaining approach above `ENDED`, and `solveTouch.ts` / `pushTogether.ts` / `resolveImpact.ts` now propagate the maximum relative impulse residual whenever `STEPS = 10` is exhausted above `STILL` and emit an `"undecided"` finding alongside the last-step impulses.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/services/AutoMoviePhysicsImpact.test.ts` covers size/mass rescaling, unrelated bodies/axes, and opposing non-answering walls reaching the `undecided` round-budget finding, verified in targeted local Vitest (`36/36` across 27 files in `3.09 s`).

- satisfied: true

# src/services/AutoMoviePhysicsImpact.ts#AutoMoviePhysicsImpact.respond

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/impact/readResponse.ts` and `src/internal/loose-simulation/readLooseRule.ts` read two declared materials.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

`readDampingRatio.ts` cites Schwager & Pöschel (*Granular Matter* 9, 2007) and documents dimensionless `LEAST = 1/32` (`e² < 0.1%` rebound height because `ζ → ∞` as `e → 0`), `MOST = 4`, and `CRITICAL_BAND = 1e-12` (Taylor crossover at `ζ = 1`, relative error `< 6.7e-13`); `readLooseRule.ts` cites Beer, Johnston, Mazurek, Cornwell & Self (*Statics*, 11th ed., ch. 8, Table 8.1) for dimensionless dry-solid friction default `0.5` (always reported via a finding).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

No module state. A pair is read the same in either order, and a conflict is told (`readResponse.ts:62-65`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`readResponse.ts` emits `"missing"` warnings when two layered `pressed` materials sit over each other (`pressed: null`), when materials omit friction/restitution, and when a compliant linear-dashpot contact has `restitution < 1/32` (naming the `1/32` damping-ratio floor), verified in `readResponse.test.ts` (`23/23` across 12 files).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/services/AutoMoviePhysicsImpact.test.ts` and `src/internal/impact/readResponse.test.ts` cover material pairs, conflicts, two-layer press warnings, and compliance/compression dimensional rescaling through `respond`, verified in targeted local Vitest (`36/36` across 27 files in `3.09 s`).

- satisfied: true

# src/services/AutoMoviePhysicsImpact.ts#AutoMoviePhysicsImpact.weigh

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/services/AutoMoviePhysicsImpact.ts:330-334` returns the stated mass or that of the solids.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

The fallback is the uncited water and ball assumption (`assumeLinkMass.ts:10`, `assumeMass.ts:12`). Repair: cite it or take a density from the request.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

A pure function of the link's mass and solids.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`AutoMoviePhysicsImpact.ts:333` assumes a mass when none is stated and returns it bare, with no finding. Repair: return the assumption as a finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/services/AutoMoviePhysicsImpact.test.ts` tests `AutoMoviePhysicsImpact.weigh` directly on stated masses and length-rescaled box solids, verified in targeted local Vitest (`36/36` across 27 files in `3.09 s`). Lack of findings on the bare mass signature is recorded under integrity.

- satisfied: true
