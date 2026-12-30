# src/services/AutoMoviePhysicsBodyParting.ts#AutoMoviePhysicsBodyParting.part

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The reported outcomes apply only to earlier implementations. Physics lacks independent review and current consumer results. Compare the resulting parts and finding order before a split, after the split and on restoration. Count visits to unchanged pieces and retained ownership records.

`@automovie/physics` owns evaluating the rigid-body velocity field and linear/angular momentum balance at the instant a body parts into pieces (`src/services/AutoMoviePhysicsBodyParting.ts#part`, delegating to `src/internal/parting/partBody.ts`, Goldstein Ch. 5). Each piece receives `linear = v + omega x (origin - centre)`, `angular = whole.angular`, `momentum`, and `moment = I_piece * omega`, while returned deficits (`mass`, `momentum`, `moment`) and `missed`/`range` findings trace directly to caller `whole`, `pieces`, and `tolerance` (default `1 / 1000`). Discrepancies are reported rather than redistributed, and invalid inertia never suppresses an independent missing-mass finding. It serves arbitrary piece counts, tilted axes, subnormal inertias, thin plates, rods, and dimensional rescalings (`sL, sM, sT`) without subject-specific branches. Full unit file `src/services/AutoMoviePhysicsBodyParting.test.ts` passed (`8/8`).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied in `partBody.ts` (`8/8` passed in `src/services/AutoMoviePhysicsBodyParting.test.ts`): reads each piece once (`reads === count` at `N = 8, 16`), reuses `speed` directly when `piece.origin === piece.centre`, skips parallel-axis accumulation once any inertia is invalid, filters diagonal tensors and axis-aligned plates with 0 BigInt allocations, invokes exact BigInt dyadic validation only on underflowed or ambiguous minors, and accumulates the six parallel-axis inertia components (`xx, yy, zz, yz, zx, xy`) in scalar locals without per-piece array allocations.
- Physical response: Reviewed and applied; instantaneous rigid-body kinematics and momentum balance in closed form with 0 simulation starts.
- Coupling: Reviewed and inapplicable; instantaneous parting snapshot has 0 coupled solver groups.
- Collision pruning: Reviewed and inapplicable; 0 collision pairs or broadphase visits.
- Continuous clearance: Reviewed and inapplicable; single-instant velocity split.
- Contact and convergence: Reviewed and applied to conservation and sign certification (`8/8` passed): 0 solver rounds, linear and angular momentum conservation checked within caller `tolerance` against radius of gyration `sqrt(greatest / whole.mass)` and `greatest`, overflowing inertia tensors (`overflowsBinary64` including `Infinity` diagonals) rejected cleanly with `range` findings before scaling or dyadic decomposition, and PSD plus triangle-inequality checks certified via exact BigInt fallback on ambiguous minors.
- Approximation: Reviewed and applied; FastTwoSum plus `16 * Number.EPSILON` screen decides well-conditioned tensors conservatively and falls back to exact `bigint` dyadic arithmetic on every ambiguous boundary.
- Total cost: Reviewed and applied in `partBody.ts` (`8/8` passed): `O(P)` single-pass piece traversal (`reads === count` guarded at `N = 8, 16`) with 0 BigInt allocations on well-conditioned tensors and scalar parallel-axis accumulators (0 temporary `Float64Array` allocations), beating unconditional BigInt decomposition and multi-pass loops.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`part` computes each piece's velocity, momentum, and angular momentum once in `moved`, reuses `speed` without repeating `V.cross` when `piece.origin === piece.centre`, and reuses `item.momentum` and `item.moment` directly in the whole-body residual pass without recomputing `turnBy` or `V.scale`. Direct one-shot computation is justified for a single parting instant with zero global caches, and `src/services/AutoMoviePhysicsBodyParting.test.ts` (`8/8`) verifies `restores velocities, momenta and ordered findings after editing and undoing a piece` against fresh `part(...)` inputs.

- satisfied: false
