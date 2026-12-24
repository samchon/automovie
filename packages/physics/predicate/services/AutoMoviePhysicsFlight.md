# src/services/AutoMoviePhysicsFlight.ts#AutoMoviePhysicsFlight.fly

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

`flyBody` in `src/internal/free-flight` reads a mass seen from a root, solids, places, attitudes, speeds and the response of each pair, all from the request. Whether a body is a ball follows from its one sphere around its centre of mass and not from a name. Which axis a turn is steady about follows from its inertia. No action, body part or kind of thing is read, and what follows on a touch is what the pair states.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

- The way under weight is the parabola. The time to a place is a root of a polynomial for each piece of the way of that place (`findFlightTime`), isolated through the roots of its rate, so none is passed over.
- The turning follows from the constant angular momentum, for a body that keeps its shape and for one that changes it: Dullin and Tong 2016, theorem 1. A wanted attitude is a Newton solve in the three numbers of that momentum. How the attitude follows them is integrated beside it (`solveTurn`).
- Forces that depend on place and speed are followed as momentum with that of the fluid that moves along, after Kanso, Marsden, Rowley and Melli-Huber 2005, by the steps of Dormand and Prince 1980 with the curve of `DOPRI5` (Hairer, Nørsett and Wanner 1993, II.4 to II.6).
- The begin under such forces is found by flights: the correction of Broyden 1965 with the halving of Deuflhard 2004, section 3.3.
- The first touch is proven by `AutoMoviePhysicsClearanceProof` along the stored curves, whose greatest rates are known piece by piece (`boundMove`). The impact is that of `AutoMoviePhysicsImpact`.
- Sliding, rolling, spinning and resting follow one another as in `pooltool/physics/evolve/__init__.py` of pooltool `b0d23067c9eb` (Apache-2.0, method only). Their laws are written anew for a slope and for forces, so no line is taken over.

Constants: each of at most five approximations gets a tenth of the tolerance, which leaves half to others. Newton for a turn ends after 15 steps, because 40 foldings of a body needed 4 to 7. The search under forces ends after 12, twice what a begin within half of the way needs. A flight has at most 1,000 parts, because a ball that keeps 99 % of its speed meets a floor 380 times from a metre on. A bounce that rises less than the share of the tolerance ends the bouncing, so no speed is chosen by eye.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMoviePhysicsFlight.test.ts` holds the promises on slabs, tops, balls of 1 mm to 10 m, a folding body, a body with a wheel inside and a plate in a fluid. The expected numbers come from closed forms or from sums that share no code with the service:

- 200 throws under four weights against the parabola, a centre of mass aside of the root, a top with two rates, the flip about the middle axis, a body that draws itself in with `2 ln 2`.
- Sliding until rolling for two inertias and three frictions, rest by rolling friction, a braked spin, slopes of 5 to 60 degrees, the sum of all bounces, a pass over a floor for four durations.
- The depth and the time of a resistance, a dart that sticks, passes, goes in or bounces, air with a constant drag number, a circle in a field with a centre, a perfect fluid that takes no energy.
- Lengths by 0.01 and 100, and equal bits for equal requests.

Not satisfied yet, because none of these tests was run, and what was tried outside the repository covers a part: the fall in air within 2.3e-6 m, the top within 0.003 degrees, momentum and energy of a free turn, sliding until rolling to the last bit, a depth within the tolerance and a ride on a moving plate. Written and never run at all are the begin under forces, the pass over a floor, the way out of a solid that resists, the end of a face, the turn of a changing shape to a wanted attitude, and the second of a touch since its last correction. Repair: run the test file, and set this clause by its result.

- satisfied: false
