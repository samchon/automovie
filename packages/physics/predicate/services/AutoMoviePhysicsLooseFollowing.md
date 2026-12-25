# src/services/AutoMoviePhysicsLooseFollowing.ts#AutoMoviePhysicsLooseFollowing.choose

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/loose-simulation/chooseMover.ts:11-19` reads a part's type, whether simulation is asked and the stated kinds of statements. These are mechanics, not subjects.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

A pure dispatch with a stated rule: asked means simulation, joints mean pose, only shown statements mean lag (`chooseMover.ts:3-18`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

`SHOWN` (`chooseMover.ts:4-8`) is an immutable set. The answer does not depend on the order of the statements.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

It computes no quantity and uses no tolerance; it says why it chose.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/internal/loose-simulation/followLoose.test.ts` tables every loose type (`cord`, `sheet`, `volume`, `joints`) against every statement kind and empty lists through `AutoMoviePhysicsLooseFollowing.choose`, verified in targeted local Vitest (`36/36` across 27 files in `3.09 s`).

- satisfied: true

# src/services/AutoMoviePhysicsLooseFollowing.ts#AutoMoviePhysicsLooseFollowing.follow

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/loose-simulation/followLoose.ts` reads a chain's lengths, lag times, roots and solids. Words such as hair appear only in prose.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

`followLoose.ts` cites Rao (*Mechanical Vibrations*, 6th ed., ch. 2) for the critically damped second-order lag/pendulum filter and Hairer, Nørsett and Wanner (*Solving Ordinary Differential Equations I*, ch. II.4) for adaptive step-doubling Richardson error estimation, derives the 12-bisection step floor `(end - start) / 4096` (scaling linearly with duration) and the `1e-9` / `1e-12` tolerance-relative rounding floors, and states that hitting the step floor above tolerance emits a `"missed"` finding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

No module-level cache. Buffers are made per call.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`followLoose.ts` compares the single step against two half-steps and midpoint cubic interpolation even at the step floor `minStep`, reporting a `"missed"` finding via `report.tell` whenever remaining error exceeds the caller's distance tolerance.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/internal/loose-simulation/followLoose.test.ts` covers limp/stiff bends, plumb-line acceleration, wind drag, and simultaneous length/time rescaling through `AutoMoviePhysicsLooseFollowing.follow`, verified on the current head in targeted local Vitest (`36/36` across 27 files in `3.09 s`).

- satisfied: true
