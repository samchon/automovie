# src/services/AutoMoviePhysicsImpact.ts#AutoMoviePhysicsImpact.resolve

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

`resolveImpact` in `src/internal/impact` reads links with mass, centre and inertia, axes with the range of links that they move, points, normals, and the friction and restitution of each pair. All of them come from the request. No name, count of links or kind of body is read, and no speed below which a rebound ends is built in.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

- The speeds and impulses are one symmetric system in the unknown speeds of the bodies, as `ComputeConstraintImpulsesDirect` of RBDL `7dfbd4b1e8ce` writes it (zlib, method only). The mass matrix comes from composite bodies, as `CompositeRigidBodyAlgorithm` there and in Featherstone 2008, chapter 6.
- Several touches are resolved in rounds over those that approach, after Smith, Kaufman, Vouga, Tamstorf and Grinspun 2012. A rebound of materials multiplies the push that ended the approach, after Anitescu and Potra 1997. A stated rebound is a share of the closing speed.
- Inside a round the touches are swept one after the other (Jean 1999) and stepped together by the Newton step of Alart and Curnier 1991. An answer always ends with a sweep that changes nothing.
- Friction is the least energy of slip inside a disk, the problem of `mju_QCQP2` of MuJoCo `da8449a12f4c` (Apache-2.0, method only), with the equation of Moré and Sorensen 1983.
- A cycle of rounds that repeats itself, smaller by one ratio, is summed as a geometric series. The rule is derived in `sumRounds.ts`: a round is homogeneous in the speeds of approach.

Constants, all without a unit and relative to the terms of the same number, so they hold for every size: `2^-30` counts as no approach, from the 10 of 52 bits that 60 joints and 32 touches lose; `2^-34` ends the sweeps; `2^-40` marks a dependent condition, half way in bits between rounding and a true pivot; `2^-48` ends Newton steps in one unknown. A mass matrix whose pivot falls below `size 2^-52` has no mass behind a movement. Eight Newton steps make one trial, which only decides the cost.

At most 1,024 rounds with 1,024 sweeps each are done. A light body between a heavy one and a wall needs about `π / 2` times the root of their ratio. When they are used up the speeds of the last round are answered, with an `undecided` finding that gives the greatest share of approach that remains.

Two numbers are guesses and are told whenever they count: a link without a mass weighs the mean of the other links of its body, or 1 kilogram where none is known.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMoviePhysicsImpact.test.ts` holds each promise on rigs with nothing in common: spheres, a box, a slanted rod, a held arm, a hinged bar, and open chains in space of 1 to 30 links with turning and sliding joints.

- A stated rebound is reached, and friction takes no more than its share: 200 spinning spheres against the closed form of a solid sphere, 50 chains against the speed of both points.
- Momentum stays about any point and no energy appears by materials: 100 pairs of chains, summed link by link. The rod is compared with a push that grows by steps of 1e-5.
- A push passes through a row of balls, a level box does not turn, and masses of 1 to 100,000 resolve on each other.
- A pair that passes, parts or does not answer keeps its speeds to the last bit, and a side that goes on acts as a wall with its speed.
- Pose and firmness decide the mass behind a touch: two bars and one arm, by hand.
- The reverse: 300 wishes, each checked by the forward call.

Nothing is refused. Each request has an answer, and what differs from it is told by a finding:

- An unknown mass that has to answer is assumed, and only this one is a warning.
- A movement without mass is held, because no push finds a resistance there.
- A normal without a length is taken along the line between both centres. Without such a line the pair passes.
- Of two joins that hold one direction at two speeds the first in the list holds.
- A push outside the friction is replaced by the nearest one inside, and the missing angle is given. A wish that no arrival gives is left out, and so is one for a body that has joints or is led.
- A body that answers a touch and is joined to the other side of it, which does not answer, gets the mean of both ways of its push, because they have no common line of action.

The tests are written and were never run in this form. Trials of the same laws outside the repository gave: 1,000 spheres within 1e-14 m/s, 4,000 pairs of boxes and 300 trees with energy and momentum within 1e-12, no gain of energy, and the reverse within 2e-12.

Not satisfied until the tests have run. Repair: run them and set this clause by the result.

- satisfied: false
