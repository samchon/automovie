# src/services/AutoMoviePhysicsLooseHanding.ts#AutoMoviePhysicsLooseHanding.hand

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`hand` forwards the caller's loose state and `continues` flag to `src/internal/loose-simulation/handLoose.ts#handLoose`. It returns a state stripped of request-bound contact/hold memory while preserving places, speeds, rest shape and cut point/cell state, or returns an error with places/speeds/rest when the mesh memory is unreadable. All data comes from the caller state; no branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Request-local memories are dropped; only points/cells of cut parts, places, speeds and rest shapes are copied. With `continues: true`, cut progression state is preserved; otherwise open cuts stay open and unreached holds remain.
- Animation separation: Reviewed and applied. State translation only; no dynamics simulation starts, no pose is overridden and no supplied curve, timing or attachment is mutated.
- Relative-frame coupling: Reviewed and applied. One handed state contains parts from one prior request; coupled parts retain their shared cut/topology identity but no carrier motion or reaction is re-simulated.
- Clearance pruning: Reviewed and inapplicable. No collision pair or spatial query runs.
- Continuous clearance: Reviewed and inapplicable. State handoff makes no interval clearance claim.
- Geometric refinement: Reviewed and inapplicable. No solver or root refinement runs.
- Approximation: Reviewed and applied. Numeric arrays are copied exactly as supplied; only unreadable mesh memory is dropped with an error while coordinates/speeds/rest remain, and `continues` semantics prevent mixing differing statement/second bases.
- Total cost: Reviewed and applied. Copies only required arrays (places, speeds, rest, cut topology) and drops per-request memory; no full simulation history is copied. Work is linear in retained points/cells.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The returned state owns copied places/speeds/rest/cut identity, while request-local touch/hold memory is released rather than carried into the new request. An edited prior request cannot leak memory through the handoff, and no global cache exists.

- satisfied: true
