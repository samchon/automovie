# src/services/AutoMoviePhysicsWaySearch.ts#AutoMoviePhysicsWaySearch.find

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/way-search/` reads pairs, freedoms with costs, a room and a distance function from the caller. No action or body is named.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

`listSides.ts` and `findSide.ts` cite pattern/direct search (Kolda, Lewis and Torczon, *Optimization by Direct Search*, SIAM Review 45(3), 2003) and state the dimensionless scale-invariant origins of `SIDES = 8` (octant azimuth stencil), `ASIDE = 2` (trust-region lever-arm ratio), `BETTER = 1e-9` (relative tie-breaker), and `ALONG = 1e-6` (`squareDirection.ts`, Gram-Schmidt collinearity floor), as well as what is returned when no side reduces the clearance miss (`left` records the remaining miss).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#request-scoped-purity-and-determinism

A function of the request and its callbacks, with no module state.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#conservation-tolerance-integrity-and-staged-cost

`prepareWaySearch.ts:43-44` refuses fewer than two valid seconds with a `"range"` error on `["seconds"]` (verified in `AutoMoviePhysicsWaySearch.test.ts:273`), non-finite or non-positive `slack`/`cost` are refused with `"range"` findings, and any remaining clearance miss is reported in `left`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-across-scales-and-unrelated-inputs

`src/services/AutoMoviePhysicsWaySearch.test.ts` covers shapes, rescalings, determinism, and `"range"`/`"reference"` findings for refused `seconds`, `freedoms`, `stages`, and `slack` (including non-finite inputs), verified on the current head in targeted local Vitest (`36/36` across 27 files in `3.09 s`).

- satisfied: true
