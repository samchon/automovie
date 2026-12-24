# src/services/AutoMoviePhysicsLooseSimulation.ts#AutoMoviePhysicsLooseSimulation.simulate

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

`simulateLoose` in `src/internal/loose-simulation` reads points, pieces, masses, solids, holds and the answer of each pair, all from the request. Nothing names what a cord is or who holds it. A pair without a statement answers by its two materials and is listed in `assumed`.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

What is written moves cords, free rigid bodies and loose joints. Sheets, volumes, cuts, a cord that parts, cords that push each other, a stiff link behind a loose one and coupled loose coordinates have no method in the source yet. The rest is played without them, and each is told as `uncalculated`. So the clause does not hold for the whole contract. Repair: write them at the marks in `listMatters.ts`, `prepareLoose.ts`, `prepareHolds.ts`, `prepareRigids.ts`, `readFreedoms.ts` and `checkCords.ts`.

For what is written the methods are:

- Steps by the backward formula of second order for unequal steps: Hairer, Nørsett and Wanner, Solving Ordinary Differential Equations I, III.5. The ratio of two steps stays at 2, below the bound 2.41 of Grigorieff 1983. A step in which a cord strikes something firm, and the two behind it, are of first order after Moreau 1988, because a look back over the jump would throw the cord back. Their error is told by two halves, section II.4 of the first book.
- Places and pulls in one sparse system after Deul, Kugelstadt, Weiler and Bender 2018, eliminated in the order of Tinney and Walker 1967. What keeps light points between heavy ones stable is the geometric stiffness of Tournier, Nesme, Gilles and Faure 2015.
- The bend of a straight rod by Bergou and others 2008, section 4.2.
- What is firm takes all speed of a cord by a damper that only pushes, with the ratio of Schwager and Pöschel 2007.
- Friction as a spring that slips, Cundall and Strack 1979. A round body that spins about the normal is held back by the friction of an even disk, two thirds of its radius times the push, with the radius that the depth gives. Distances come from `AutoMoviePhysicsClearanceReading`.
- Drag by the formula of Sucker and Brauer in `pushRod`. The mass of the fluid that moves along by Lamb 1932, article 68.
- Rest by the greatest energy of motion, Barnes 1999.
- A begin is brought to its firm lengths by the fast projection of Goldenthal and others 2007.
- Rigid bodies by place and attitude in the same system, with a joint as rows between two bodies. Where solids strike, the speeds after it come from `AutoMoviePhysicsImpact`, at a second found by halving.

Constants: at most 24 rounds, because trials that settled needed at most 22. Steps from 1/60 to 1/7680 second, chosen by the error of the formula, which over a second stays below the tolerance. A touch sinks in by at most a tenth of the tolerance. A part rests when no point leaves a ball of a tenth of the tolerance in half a second. Settling ends after 10 seconds, six falls of a part of 10 metres. A friction that neither material tells is taken as 1/2 and a restitution as 0. Both are guesses, and a warning names them where they count.

- satisfied: false

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMoviePhysicsLooseSimulation.cords.test.ts` compares with laws: three catenaries, the period of the elliptic integral for three rods, a beam under its own weight, a cord that gives, the capstan on both sides of its bound, a slope of 25 and 30 degrees, the weight and the momentum on a plate, a resistance, a pair that sticks, passes and lets go, the speed of a fall in air, and equal bits for one request and for two. What is missing, in conflict or undecided is told beside what is played, and the tests compare both.

`AutoMoviePhysicsLooseSimulation.rigids.test.ts` does the same for free bodies and loose joints.

Not satisfied, for two reasons. The last runs, of 2026-12-24, passed all tests of the cords at commit `b2b6eece7e` and all of the rigid bodies at `1e8434add4`. What plays on beside its findings was written after them and was never run. And in `AutoMoviePhysicsLooseSimulation.test.ts` the sheet that is cut cannot pass before its part is written. Repair: write it, run all three files and set this clause by the result.

- satisfied: false
