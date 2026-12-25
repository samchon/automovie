# src/services/AutoMoviePhysicsWaySearch.ts#AutoMoviePhysicsWaySearch.find

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/way-search/` reads pairs, freedoms with costs, a room and a distance function from the caller. No action or body is named.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

The search is a heuristic with no cited work: `SIDES = 8` (`listSides.ts:11`), `ASIDE = 2` and `BETTER = 1e-9` (`findSide.ts:122`, `:125`) and `ALONG = 1e-6` (`squareDirection.ts:57`) have no origin. Repair: name the method or state the invariant and origin of each.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

A function of the request and its callbacks, with no module state.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`findWay.ts:33` answers `left: null`, nothing missed, when fewer than two seconds are given and nothing was searched. A remaining miss is otherwise reported. Repair: tell that nothing was searched.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/services/AutoMoviePhysicsWaySearch.test.ts` covers shapes and rescalings (`:166-201`), but not the current code. Repair: run CI on the current head. `unit (physics)` passed 901/901 on CI `d7d2963f66` (`160182091372`), but `0446251886` and `38f28babba` changed `src/internal/clearance/readSurfaceDistance.ts`, which this service module reaches, after that run. No CI or local run is known for the code as it now stands.

- satisfied: false
