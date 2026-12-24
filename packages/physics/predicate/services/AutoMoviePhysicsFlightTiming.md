# src/services/AutoMoviePhysicsFlightTiming.ts#AutoMoviePhysicsFlightTiming.time

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

`timeFlight` in `src/internal/free-flight` reads places, speeds, heights and directions as numbers, and of the body its mass, its inertia and the forces on it. Nothing names what flies or who throws it.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

- With the way `D(T)` to the place less the fall, a body leaves with `D / T`. So each wish is a polynomial in `T` for each piece of the way of the place, and the least speed lies where the rate of `D² / T²` is 0. All roots are isolated through those of the rate (`findRoots`).
- The turn of the body decides where its root lies at the arrival. Time and turn are brought in line in at most 12 rounds.
- Under forces that depend on place and speed, the begin is corrected by flights after Broyden 1965, and the time by the line through two of them.

Constant: a speed may miss its bound by `2^-30` of itself through rounding.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMoviePhysicsFlightTiming.test.ts` compares each row of wishes with the fall by hand: heights onto something higher and lower for bodies of 10 g to 900 kg, the slowest begin against its neighbours, both ends of a range of speeds, directions of 20 to 70 degrees, places that move, and flights that are asked for with the times that were found. Refusals state the least speed that would do.

Outside the repository 5,000 polynomials, 2,000 throws and 40 moving places were compared with samples, and the height and the slowest begin of the test file came out right. Not satisfied yet, because the test file was not run, and the time through air was never tried. Repair: run the test file, and set this clause by its result.

- satisfied: false
