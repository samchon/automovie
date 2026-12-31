# src/services/AutoMoviePhysicsWaySearch.ts#AutoMoviePhysicsWaySearch.find

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`find` returns the departures that lead a movement around what it comes too near to, and the deepest miss that is left. Physics owns the distances and the choice of a side. The caller owns the pose, how a point moves with each freedom and what the joints admit, through `pose`, `lean` and `hold`.

[find](../../src/services/AutoMoviePhysicsWaySearch.ts) calls [findWay](../../src/internal/way-search/findWay.ts). [prepareWaySearch](../../src/internal/way-search/prepareWaySearch.ts) reports a slack or cost that is not above 0, fewer than two seconds with a pose, and pairs without a link, a solid or a distance. It searches the rest. [findRun](../../src/internal/way-search/findRun.ts) takes the deepest miss that the way can leave and come back from, and [findSide](../../src/internal/way-search/findSide.ts) finds the departure there. No step names a subject.

`findSide` applies `hold` over the run of the deepest pair. `heldOver` in `findWay` applies it at every other second at which the second attempt keeps the whole departure. `hold` only takes a departure nearer to the way, so a later second can undo an earlier one only where a joint admits a departure and refuses a smaller one. `playMovement` in Kinematics limits the joints again for that case. Departures at eased seconds outside the run are not held, because the search has no tolerance for a freedom. The contract of `find` promises `hold` only where the key is kept.

Compiler registers `find` in `internal/staging-compilation/registerPasses.ts`. Kinematics calls it for every body that leaves its way in `internal/edge-passing/findDepartures.ts`, limits each joint through `keepRanges` and `keepSwings` in `internal/leg-solving/playMovement.ts` and measures the laid movement again. `measured` passes the observer only on dispatch. `findWay` keeps it on the active search and leaves it out of both the caller’s props and the prepared data.

The public controls below exercise the service directly. Consumer verification and independent review remain open.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. A clear way ends after one reading, without an index of misses or a side. Every way is the declared one at both ends. Where an end misses as much as the deepest second, no way can miss less, so `findWay` looks for no side and places nothing more. `missAt` reads only the pairs whose stage holds the second. `src/services/AutoMoviePhysicsWaySearch.test.ts#a stage boundary reads only the pairs ending there` bounds those visits at two sizes. The observer counts each actual call to `pose` in `prepareWaySearch`, `findSide` and `readWay`, even when refused, and each [readWayPair](../../src/internal/way-search/readWayPair.ts) query before dispatch. It charges neither a fresh pose for copying stored coordinates nor a pair test for a reused miss.
- Physical response: Reviewed and applied. The movement is prescribed and a detour is a choice of path, so no simulation starts.
- Coupling: Reviewed and applied. All freedoms share one departure, weighted by their costs, because they move the same pair. `#two that meet each give way by half` and `#two freedoms share a departure against their costs, and the cheaper one goes further` detect a wrong share. No group of bodies is solved.
- Collision pruning: Reviewed and applied. Each pair passes the enclosing balls in `readClearanceEnd` before its narrowphase. A second without a departure keeps its misses and needs no distance.
- Continuous clearance: Reviewed and inapplicable. The contract reads the way at the given seconds and says that a passage between two of them is not seen. `AutoMoviePhysicsClearanceProof` proves the time between.
- Contact and convergence: Reviewed and applied. No loop is open. The search tries at most eight sides, pushes the best one once and reads the way at most twice with a departure. What is still missed stands in `left`. `#what would first have to go back out of a pocket is told` checks that finding. An attempt starts when a side gives a usable detour. The second starts before `heldOver` and counts as a renewal because it uses the misses of the first.
- Approximation: Reviewed and applied. A side is proposed from the tangents that `lean` gives and is accepted only after its pose was placed and read. A way replaces the declared one only where its deepest miss is smaller. `src/internal/way-search/readDeparture.ts` copies the stated key at either endpoint and throughout a shared hold, so subtracting a large departure cannot erase a small end value. The cubic is evaluated only inside a changing span. `readWay.ts` advances one cursor through the sorted seconds. An isolated read searches by halves and holds the outer key beyond the interval. The endpoint change has not been run.
- Total cost: Reviewed and applied. With N seconds the search places N declared poses, at most ten at the deepest second, N − 3 for the first attempt and N − 2 for the second one. The second attempt stops at the first second that misses as much as the best way, because only a smaller miss is kept. The first one is read to its end, because the second one is held over all that it misses. Four stored poses serve `findSide` and `listSides`. The chosen side is not placed again in the first attempt, in the second one while `hold` leaves it unchanged, or in `findSide` when it was placed last. Placing all of these would add up to seven poses. A pose sweeps a whole rig in Kinematics. `#8334: prepareWaySearch poses directly into contiguous declaredPlaces, readWay skips unchanged seconds, and writeDepartures compacts untouched freedoms` admits 3N + 24 poses, so it does not detect those seven. `hold` runs over the run for each of the nine departures that are tried, and once more at each held second outside it.

The three `way search work` cases in `src/services/AutoMoviePhysicsWaySearch.test.ts` passed. For eight and sixteen unique seconds a clear way and a tied endpoint took one pose and one pair query per second with no detour. Failed placements were counted without a subsequent pair query. For a ball inside another ball the chosen side was placed once. One eased attempt took 17 operations including preparation, a held second attempt raised the total to 21 and a losing held attempt ended at 19. Each call matched the ordinary result, findings and pose sequence. The separate case of a second pair outside the deepest run with a tighter `hold`, the other cited cases on this revision and independent review remain open.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`prepareWaySearch` checks the request once, takes each part from one set of grounds and stores the declared pose of every second in one buffer. [placeDeclared](../../src/internal/way-search/placeDeclared.ts) is the only reader of that buffer, for the whole way and for the side search. The contract of `pose` says that equal input gives the same pose, so a copy stands for a call.

`findWay` keeps the misses of the declared way by second, and an attempt reuses them wherever its departure is 0. `findSide` returns its departure with all that it misses at the deepest second. [readWay](../../src/internal/way-search/readWay.ts) takes these misses there only when every freedom has the same number, so a departure that `hold` changed is read anew. `src/services/AutoMoviePhysicsWaySearch.test.ts#reuses unchanged seconds and restores every cached miss after editing a departure` counts no pose and no visit to the pairs after the edit is undone, and it compares each result with a fresh search.

Each call prepares the parts of its pairs anew. `findDepartures` calls once for each option of a body and stops at the first one that keeps every gap. The preparation visits the corners of a part a fixed number of times, while the declared way alone reads the pairs at N seconds. A store that outlives the call would save little and need an owner. The trees and cores themselves come prepared from the caller, and `prepareWayPoses` in Kinematics keeps the declared poses between the options.

A pose that is no longer asked hides no finding. Kinematics reports a missing declared pose from `poses.at`, which the declared way asks at every second before any side is tried.

Everything is released with the request, and nothing is global. The observer cases check reuse within the call. The edit control has not been rerun on this revision and independent review is outstanding.

- satisfied: true
