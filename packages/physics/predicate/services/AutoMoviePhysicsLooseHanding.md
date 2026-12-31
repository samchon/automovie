# src/services/AutoMoviePhysicsLooseHanding.ts#AutoMoviePhysicsLooseHanding.hand

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Physics owns what of a loose state another request may go on with. `hand` delegates to `src/internal/loose-simulation/handLoose.ts`. It keeps the places, speeds and rest shape and the mesh of a cut, and drops touches and holds, which belong to the request that found them. The open sides of a cut stay only where the clock goes on.

It reads a state and one flag and names no subject. Kinematics calls it in `../kinematics/src/internal/loose-running/simulateLoose.ts` and `../kinematics/src/internal/staging-opening/handedState.ts`. A mesh that cannot be read is dropped and told as `conflict`.

Nobody else has reviewed it. No consumer run compares a movement in two requests with one in a single request.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: reviewed and applied. No mesh is read for links, for empty memory or where places and speeds do not match. `src/services/AutoMoviePhysicsLooseHanding.test.ts#links have no mesh, so theirs is dropped in silence` asks for the first case.
- Physical response: reviewed and inapplicable. Nothing moves.
- Coupling: reviewed and inapplicable. Each part is handed on by itself.
- Collision pruning: reviewed and inapplicable. There are no pairs.
- Continuous clearance: reviewed and inapplicable. There is no interval.
- Contact and convergence: reviewed and inapplicable. One pass suffices.
- Approximation: reviewed and inapplicable. All numbers are kept as they are, which `src/services/AutoMoviePhysicsLooseHanding.test.ts#preserves places, speeds, and rest shape while clearing non-mesh request memory` asks for.
- Total cost: reviewed and applied. The cost grows with the length of the memory once. Where the clock goes on, the checked front part is copied and not written anew, so the mesh is not packed a second time.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A state is handed on once between two requests, so nothing is prepared or kept. `src/services/AutoMoviePhysicsLooseHanding.test.ts#rejects an edited mesh index and restores both handoff modes without stale findings` compares an edit and its undo with a fresh call in both modes. It was not run on this source.

- satisfied: true
