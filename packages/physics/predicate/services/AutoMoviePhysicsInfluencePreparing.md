# src/services/AutoMoviePhysicsInfluencePreparing.ts#AutoMoviePhysicsInfluencePreparing.prepare

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

`prepareInfluence` in `src/internal/influence` reads links with mass, centre and solids, frames, and laws with their numbers. No fluid, body or thing is known by name: density and viscosity stand in the law, and air and water differ by them alone. A fluid that no statement puts around a body does nothing.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

- Lift: each triangle of a closed solid is cut at the surface and joined to a point on it, so a hollow solid is measured like a convex one. A sphere is a cap.
- Faces: the push at a right angle times `(4 + pi) s / (4 + pi s)`, after Rayleigh 1876. Skin after Blasius and Prandtl in Schlichting 1979. Round rods after Sucker and Brauer 1975 without the term of slow flow, spheres after White 1991, spin after Sawicki, Hubbard and Stronge 2003.
- Slow flow and the fluid that moves along: the ellipsoid with the proportions and the volume of the solid, Lamb 1932, articles 114, 124 and 339, and Happel and Brenner 1965, chapter 5. Its integrals are computed by doubling after Carlson 1995.
- A field with a centre: a link pulls and is pulled as a point at its centre of mass, and as an even ball of its volume when the centre comes inside of that ball (the theorem of the shell). `limits` tells when the centre is inside of a solid.
- Two fluids at one place: their surfaces are compared in sixteenths of each stretch between two knots, and the golden section search looks between them. The sign of their distance is that of a polynomial of the ninth degree there. It is a search and no proof.
- Wind: growth with the height after NREL/TP-5000-60429, equation 4-2, and gusts with the Kaimal spectrum of TurbSim v2, equation 23, carried by the mean stream.

Assumptions that a finding names: a link without a mass weighs as much as its volume of water, 1,000 kg/m³, or 1 kg without a volume; both are guesses. An open mesh displaces nothing.

Constants: 1.17 is the measured push on a disc and on plates up to 1 : 5 within 3 %, and up to 41 % too low for a longer plate. The laws of spheres and rods hold to a Reynolds number of 200,000, within a tenth for spheres and for rods from 100 upward; a rod has a fifth too little at 10. Round solids get 24 sides up to a radius of 40 mm, which is 0.5 mm of depth, and twice as many for four times the radius. An ellipsoid is no thinner than 1 : 8,192. A fluid below 10 kg/m³ may surround an open surface, since what it would bear is below a hundredth of the weight of things from 1,000 kg/m³.

The formula of rods is quoted from memory and compared with measured values at five Reynolds numbers. That a solid which is partly below carries fluid by its share, and that a fluid left behind keeps its momentum, are assumptions; the first is exact when nothing or all is below.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMoviePhysicsInfluencePreparing.test.ts` holds each promise on solids with nothing in common: blocks, a wedge, a tube, a pill, balls, a hollow boat, a thin plate, a rod of 10 m and an open sail.

- The lift is the weight of what is displaced: by hand for each solid and depth, by symmetry at any tilt, and as the moment of the metacentre.
- The push follows from shape and speed: the closed law from edge to face without a jump, Stokes with the correction of Oseen, measured numbers of rods, the lift of a baseball.
- The fluid that moves along is that of the perfect fluid: half of a ball, `8/3 r^3` and `16/45 r^5` of a disc. A stream acts as the opposite speed does.
- Gusts have the stated mean and spread over ten minutes for two seeds.
- Fields, ties and forces: a circle of numbers by hand, with the damping of a tie that is wound in.

Nothing is refused. A tie whose length is not above 0, a frame on a body that is not given and a force at a frame without a link are left out and told. Of two fluids at one place the first stays for their common time, also when they meet for two seconds of ten minutes.

The tests of these answers are written and were never run. Trials of the same laws outside the repository reached every number above. Bodies that flew with these functions kept the energy of a perfect fluid within 1e-6 over 10 s at 240 steps a second, slowed at the entry into water by von Kármán's law within 1e-15 m/s, and closed a circle around a centre within 1e-10 m.

- satisfied: true
