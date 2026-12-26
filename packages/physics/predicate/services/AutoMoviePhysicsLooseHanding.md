# src/services/AutoMoviePhysicsLooseHanding.ts#AutoMoviePhysicsLooseHanding.hand

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/loose-simulation/handLoose.ts:12` moves the state of a loose part to what continues it. No kind of matter is named.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

State transfer: the invariant is that places and speeds are kept and mesh memory is rewritten for the continuing part.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

No module state. A new state is returned.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`unpackMesh.ts` takes numbers for a mesh only when their counts are whole, each corner is a point, the cells are of one kind and the weights of each point sum to 1. `handLoose.ts:33-42` tells a memory of a loose part of points whose mesh cannot be read as a `conflict` and drops it. Places, speeds and rest shape stay. Links have no mesh, so theirs is dropped in silence.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/services/AutoMoviePhysicsLooseHanding.test.ts` tests `AutoMoviePhysicsLooseHanding.hand` directly across places, speeds and rest shape, valid meshes with and without a clock that goes on, eleven kinds of damaged memory, links without a mesh, and length and time rescaling. `src/services/AutoMoviePhysicsLooseSimulation.cuts.test.ts` compares a run that was handed on with one that was not interrupted.

- satisfied: true
