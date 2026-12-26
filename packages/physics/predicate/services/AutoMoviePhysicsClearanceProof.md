# src/services/AutoMoviePhysicsClearanceProof.ts#AutoMoviePhysicsClearanceProof.prove

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/clearance/proveClearance.ts`, `proveOverTime.ts` and `proveOverBox.ts` read links, poses, travel bounds and pairs from the caller.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

hpp-core is cited for the margin (`proveOverTime.ts:25`), `SLACK = 0.001 m` (`proveClearance.ts:23-27`) is the fixed-metre fallback from `dynamics/SKILL.md#contact-and-clearance` (Drake `MultibodyPlantConfig::penetration_allowance`, always reported via a `"range"` finding when substituted), `RESOLUTION = 2^-20` is a dimensionless domain-halving fallback (also reported via `"range"`), `LOOP_SHARE = 0.1` (`proveClearance.ts:289-294`) is a dimensionless 10% share of caller `slack` rescaling linearly with length, and exhausting `props.most` returns `type: "undecided"` with unproven `spans` and `reason`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

No module-level cache. The answer is a function of the request.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

A replaced slack or resolution is told (`proveClearance.ts:48-50`, `:75-81`), a spent pose budget answers `undecided` with its place, and a pair with a broken solid is untested, not clear (`src/services/AutoMoviePhysicsClearanceProof.test.ts:488-533`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/services/AutoMoviePhysicsClearanceProof.test.ts` covers rescaling (`:151-161`), turns, loops, and budgets, verified on the current head in targeted local Vitest (`36/36` across 27 files in `3.09 s`, including `a scale change leaves the margin scaled`).

- satisfied: true
