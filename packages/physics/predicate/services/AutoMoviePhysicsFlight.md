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

Guesses, each of which is told when it counts: 1,000 kg/m³ for a body without a mass, or 1 kilogram without a volume; an even ball in place of a missing inertia, of 1 metre where no solid tells its size; 1 millimetre and 0.1 degrees for a tolerance of 0; and a search every 1/960 second where no proof of a touch is found.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMoviePhysicsFlight.test.ts` holds the promises on slabs, tops, balls of 1 mm to 10 m, a folding body, a body with a wheel inside and a plate in a fluid. The expected numbers come from closed forms or from sums that share no code with the service:

- 200 throws under four weights against the parabola, a centre of mass aside of the root, a top with two rates, the flip about the middle axis, a body that draws itself in with `2 ln 2`.
- Sliding until rolling for two inertias and three frictions, rest by rolling friction, a braked spin, slopes of 5 to 60 degrees, the sum of all bounces, a pass over a floor for four durations.
- The depth and the time of a resistance, a dart that sticks, passes, goes in or bounces, air with a constant drag number, a circle in a field with a centre, a perfect fluid that takes no energy.
- Lengths by 0.01 and 100, and equal bits for equal requests.

Nothing is refused. Each request has a flight, and what differs from it is told by a finding:

- Of statements that contradict each other the first in the text counts, and the others are named with the number that would do.
- A search that ends before its end is met gives its nearest begin and by how much it misses.
- A touch on the way of a body that is no ball is not aimed at. The body goes straight to its place.
- A turning that cannot be followed goes on evenly, and a body whose movement cannot be followed at all stays.

The whole file passed in the form that refused these cases. Not satisfied yet, because the present form with the tie that lets go was not run. Repair: run the test file, and set this clause by its result.

- satisfied: false
