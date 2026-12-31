# src/services/AutoMoviePhysicsMassAssuming.ts#AutoMoviePhysicsMassAssuming.assume

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`@automovie/physics` owns what a link weighs when its rig does not say so. [assumeLinkMass](../../src/internal/influence/assumeLinkMass.ts) reads only `solids`. The mass is their volume in water, or 1 kg when solids exist but bound no volume. The centre is the mean of the spheres around them, and the inertia is that of an even ball which reaches around all. A ground counts for nothing, and a link without solids weighs 0.

The result is always a guess, as the name of the operation says, and no finding comes with it. [weighLinks](../../../kinematics/src/internal/tree-sweep/weighLinks.ts) in Kinematics writes a `missing` warning with the number in the same step, which `sweepTree`, `findMassGroups`, `groundTieAt` and `prepareGround` pass on. Flight assumes a mass through [assumeMass](../../src/internal/influence/assumeMass.ts) with the same volumes and density. It takes 1 kg for a body without solids, where a link weighs 0, and tells it.

No branch names a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

These answers follow from the source.

- Requested work: Reviewed and applied. One pass over the solids gives sphere and volume, and a ground is skipped before either. The volume is asked for without its centre.
- Physical response: Reviewed and inapplicable. A property at rest is assumed and nothing moves.
- Coupling: Reviewed and inapplicable. Each link is weighed alone.
- Collision pruning: Reviewed and inapplicable. No pair is examined.
- Continuous clearance: Reviewed and inapplicable. The solids are read at rest.
- Contact and convergence: Reviewed and inapplicable. Nothing iterates.
- Approximation: Reviewed and applied. No curve is fitted. Water and the even ball are assumptions about an unstated quantity, so no error bound against the unknown mass exists. Lengths scaled by `s` scale the mass by `s³` and the moments by `s⁵`, or by 1 and `s²` for the fallback of 1 kg.
- Total cost: Reviewed and applied. Each solid is read once. A box, sphere, capsule or cylinder costs a fixed number of operations. [readSolidSphere](../../src/internal/influence/readSolidSphere.ts) passes twice over the points of a mesh or hull and allocates only the four numbers of the sphere. [measureSolid](../../src/internal/influence/measureSolid.ts) passes once over the faces of a closed one. A control that reads spheres and volumes in separate passes reads each solid twice. `reads each solid once for both volume and reach` in `src/services/AutoMoviePhysicsMassAssuming.test.ts` states the count and has not run on this source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call holds no state and no cache, so an undone edit gives the first mass again. `recomputes inertia after a solid edit and restores the original mass distribution` in `src/services/AutoMoviePhysicsMassAssuming.test.ts` states this and has not run on this source.

This direct calculation is justified. The mass follows from the solids alone and reads each of them a fixed number of times. A store that outlives the call would have to compare or encode the same solids to know that they are unchanged, which grows with the same points and faces. The answer is a plain value, so whoever holds the link can keep it for as long as the link is the same.

Kinematics does so and weighs each rig once for each request. [bindWeights](../../../kinematics/src/internal/leg-solving/bindWeights.ts) keeps the masses and gives them to every sweep, impact, influence and solve plan of the request. A mass movement, a request for frames and a request for measures each hold one weigher and hand it to `placeRelationSide`, `readContactPass` and `prepareStagedMotion`. [placeContacts](../../../kinematics/src/internal/contact-placing/placeContacts.ts) holds one for all contacts that it places. [prepareCheck](../../../kinematics/src/internal/least-work/prepareCheck.ts) hands that of the compile to every prepared tie, to the ways of the movement and, through [findRequirements](../../../kinematics/src/internal/least-work/findRequirements.ts), to the measures of a look. [layBases](../../../kinematics/src/internal/least-work/layBases.ts) holds one for a laying, and [movingFrame](../../../kinematics/src/internal/least-work/movingFrame.ts) reads the masses of a common mass from it at every second. A loose simulation reads each link once while it prepares its rigid bodies, in [weighLink](../../src/internal/loose-simulation/weighLink.ts), and tells the assumed number itself.

The passes that the compiler recalls by their input, such as the laying of the bases and the placing of contacts, weigh for themselves, and so does a compile after an edit. An edited rig is another object. The findings are kept with the masses, so each consumer that tells them tells the same ones. No case counts how often a compile weighs one rig.

- satisfied: true
