# src/services/AutoMoviePhysicsWaySearch.ts#AutoMoviePhysicsWaySearch.find

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

The call path reads numbers of links, solids, seconds and costs, and three functions of the caller: a pose, how a point moves with each freedom, and the room of each freedom. No branch asks what a link is, how many freedoms there are, or whether one turns or slides. Lengths follow from the two solids, from what the freedoms can carry and from the slack of the request. The number of instants is a share of the interval, and the numbers of sides, shifts and rounds are the same for every request.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

- The departure of least squared second derivative with value and rate 0 at both ends is the bent beam with two fixed ends of the theory of elasticity, `evaluateBeamKernel.ts`.
- The conditions that hold are found by the dual method of Goldfarb and Idnani (1983), `solveLeastCurve.ts`. It starts from no departure, takes up the condition that would cost most alone and leaves out one whose force comes to 0.
- A signed distance with its direction and the motion of its points gives a linear condition, and new ones are added where the found way still misses a gap, as in the sequential convex optimization of Schulman and others (2014), `smoothFromBreaches.ts`.
- The pose beside an obstacle is a damped least-squares step repeated up to six times, `shiftPoint.ts`.

Both papers are cited from their published descriptions. No code was taken over.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`solveLeastCurve.test.ts` compares the curve with the closed form of one load, and 200 random sets of conditions with every choice of conditions that could hold. `AutoMoviePhysicsWaySearch.test.ts` sends a ball past a ball that stands on its line, beside it, at the end of it and across it, past a wall over its edge, and past one with the nearer side closed. Two balls that meet give way by half each. A finger that has to touch the far side of a cup on a table goes around the cup, from two heights and at three sizes a hundred times apart. Expected values are sums of radii and edges.

A program outside the repository sent an arm of four joints and a neck of six joints from pose to pose past one to three balls and rods, still or moving. Of 450 ways that were blocked it led 394 past. A second reading of distances, written apart from this package, found none of them nearer than was asked at 998 instants, and none out of its ranges. The other 56 were answered with `none`. Whether a way exists there is not known. The dearest ways cost thousands of times as much as the middle one, and whether such a movement is worth taking is for the caller to judge.

These cases are possible and are not answered well:

- Where several contacts hold the moving part, the sides are those of the breached point alone and no lean of the carrier. No such case was tried with this code. Repair: sides for the carrier, when the pose with contacts exists.
- A way that needs a wide detour in time and place, as out of a pocket, is `none`. Repair: a search over layers of time, which starts where all sides fail.

The cases of both test files passed in a plain Node process on 2026-12-24. The suites themselves run in CI.

- satisfied: false
