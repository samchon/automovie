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

Its cases are inside `src/internal/loose-simulation/followLoose.test.ts:97-101`, through the public export, but they cover only some statement kinds and no empty list beside `sheet`. Repair: table every type against every statement kind. `unit (physics)` passed 901/901 on CI `d7d2963f66` (`160182091372`); no test was run for this statement.

- satisfied: false

# src/services/AutoMoviePhysicsLooseFollowing.ts#AutoMoviePhysicsLooseFollowing.follow

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/loose-simulation/followLoose.ts` reads a chain's lengths, lag times, roots and solids. Words such as hair appear only in prose.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

The entry path names no work for the lag or pendulum it integrates, and the step floor `(end - start) / 4096` (`followLoose.ts:109`) and the floors `1e-9` and `1e-12` (`:212`, `:244`) have no origin. Repair: cite the law and derive the numbers.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

No module-level cache. Buffers are made per call.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`followLoose.ts:109-116` takes a step at the floor length without comparing it against the tolerance, and the result returns `assumed: []` (`:186`). A miss is never told. Repair: report the remaining error.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`followLoose.test.ts` and `followLoose.cubic.test.ts` rescale neither length nor time, and the current code of this service module was not run. Repair: add rescaled cases and run CI. `unit (physics)` passed 901/901 on CI `d7d2963f66` (`160182091372`), but `0446251886` and `38f28babba` changed `src/internal/clearance/readSurfaceDistance.ts`, which this service module reaches, after that run. No CI or local run is known for the code as it now stands.

- satisfied: false
