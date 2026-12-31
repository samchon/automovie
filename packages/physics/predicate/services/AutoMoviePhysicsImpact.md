# src/services/AutoMoviePhysicsImpact.ts#AutoMoviePhysicsImpact.resolve

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`@automovie/physics` owns what an impact at one second does to the speeds of all bodies that meet. [resolveImpact](../../src/internal/impact/resolveImpact.ts) takes `bodies`, `touches`, `joins` and `pushes` from the caller. It returns the speeds behind the impact, the push of each touch and join, the energy lost and every finding.

One solver for rigid bodies with joints serves all of it. Free bodies, chains, bounds of joints, holds and touches with friction are rows in the unknown speeds, and no branch names a subject. Places, normals and the second are inputs, so static queries stay in Geometry and the schedule in Kinematics. The results go to `beginStates`, `impactsAt` and `followDeparture` in Kinematics, and to [strikeRigids](../../src/internal/loose-simulation/strikeRigids.ts) in the simulation of loose parts.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

[resolveImpact](../../src/internal/impact/resolveImpact.ts) applies the prescribed pushes before solving the held directions of each connected group. [findJoinConflicts](../../src/internal/impact/findJoinConflicts.ts) sends the speed residual and the free response columns through [eliminateRows](../../src/internal/impact/eliminateRows.ts) together. The scaled matrix alone selects the pivots. [firstJoinConflict](../../src/internal/impact/firstJoinConflict.ts) compares the first residual column with its own scale and the speed scales. Other columns cannot alter that decision. Conflicts still follow declaration order across groups. Removing a spare direction that was neither a pivot row nor a pivot column leaves all selected equations unchanged and its response zero. Removing a pivot requires another elimination only for its group. [projectJoins](../../src/internal/impact/projectJoins.ts) consumes the retained responses to form the free system once after conflicts are removed.

With H held directions and F free rows, the response has H × (F + 1) entries. One elimination suffices for a group with no conflict. This retains extra response columns during conflict selection and can recompute them for a dropped pivot. The previous single-column conflict pass also required a separate elimination at projection. [composeImpactSystem.test.ts](../../src/internal/impact/composeImpactSystem.test.ts) exercises spare-row removal and a fresh projection. It does not count elimination calls through the revised public path. [AutoMoviePhysicsImpact.test.ts](../../src/services/AutoMoviePhysicsImpact.test.ts) includes `reads the joint ranges of %i unstruck links once in chain and sibling order` for the separate input preparation cost. Verification of the combined elimination and its work count remains open.

These answers follow from the source.

- Requested work: Reviewed and applied. Only a body that answers a push, a responsive touch or a join is prepared. One with a kept root and only stiff joints is not. A body is solved for its new speeds once, after all pushes are added, and not at all when they are 0.
- Physical response: Reviewed and applied. Kept roots, stiff joints and sides that do not answer are no unknowns. The impact is a solve in speeds at one second, so no time step is taken and no simulation starts.
- Coupling: Reviewed and applied. [groupImpactRows](../../src/internal/impact/groupImpactRows.ts) joins only rows that share a body which answers. Groups of `g` rows are solved apart. A touch gives three rows, and a join or a bound gives one for each direction.
- Collision pruning: Reviewed and inapplicable. The caller names each touch, and no pair is searched.
- Continuous clearance: Reviewed and inapplicable. One second is resolved and no interval is excluded.
- Contact and convergence: Reviewed and applied. [resolveRounds](../../src/internal/impact/resolveRounds.ts) takes 10 rounds at most and then stops all touches together. One touch alone is solved directly. [pushTogether](../../src/internal/impact/pushTogether.ts) takes 32 steps at most for several, with one escape of 24 sweeps, and accepts a state only when its residual is at most `STILL`, `2^-30` of the speeds there. Each returned push is projected onto its friction cone first. What remains above `STILL` is told as `undecided`, also where the remaining approach lies below `ENDED`, which is only the share above which that approach itself is told. Pushes act on both sides alike, so momentum is kept. For materials the approach ends with `p v <= 0`, and friction under fixed pushes takes the least energy over its limits, so a rebound gives none. Where a touch without a share slides on beside one that rebounds, `givesEnergy` measures the round and replaces its pushes by the stopping ones and their share. When two frictional contacts have nearly the same tangential motion, the iteration can stall while trying to hold both contacts against incompatible tangential speeds. [holdOneTouch](../../src/internal/impact/holdOneTouch.ts) eliminates each sticking block in turn and solves the other disk with the reduced mobility. `pushTogether` tests the projected pushes in the original system at the same `STILL`. The case `nearly redundant supports release their opposed tangential loads at the friction limit` in `src/internal/impact/pushTogether.test.ts` checks the resulting normal speeds, cone limits and direction of slip at three scales. It passed along with the controls for impossible opposing loads and exhausted solves.
- Approximation: Reviewed and inapplicable to curves, since none is fitted. A missing mass counts as the mean of the other links or 1 kg and is told, as is a normal without a length.
- Total cost: Reviewed and applied. One `pushTogether` performs at most 288 factorizations of its full set of active rows: 64 in its steps, 24 in the probes and 200 along the boundary. On a stalled pair with two unknown normal pushes, up to two additional three-row factorizations with four right sides can replace the search along the boundary. A group therefore costs a bounded multiple of `g³`, and the request a multiple of the sum of `g³` over the groups. One system over all rows costs the cube of their sum and exceeds that as soon as two groups exist. The mass matrix of a tree is factored along its branches without fill. Newton steps reuse one workspace and the trial buffers. Points are added as numbers, and a list of them is built only after an overflow. The guards for scaled factors in [factorSymmetric](../../src/internal/impact/factorSymmetric.ts) and [composeImpactSystem](../../src/internal/impact/composeImpactSystem.ts) now name the overflow and the underflow that they catch.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A direct solve fits, because each impact has its own pose, speeds and touches. Within one request the mass matrix of a body is factored once and serves the rows, the rounds and the final speeds. Nothing survives the request, so an undone edit gives the first pushes and findings again. `matches fresh impulses and findings after contact edits and undo` in `src/services/AutoMoviePhysicsImpact.test.ts` passed in the focused run.

The findings come back with the value in one answer, and `beginStates`, `impactsAt` and `strikeRigids` pass them on. [followDeparture](../../../kinematics/src/internal/strike-resolving/followDeparture.ts) in Kinematics resolves a second impact in which the bodies that leave stand firm. That is another request with other speeds and restitution, and no repetition of the first. It returns the findings with the value, and [impactsAt](../../../kinematics/src/internal/strike-resolving/impactsAt.ts) places them at the strike, leaving out what the first impact told in the same words. So an `undecided` residual of the second impact is not lost.

- satisfied: true

# src/services/AutoMoviePhysicsImpact.ts#AutoMoviePhysicsImpact.respond

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`@automovie/physics` owns how two materials answer each other. [readResponse](../../src/internal/impact/readResponse.ts) derives friction, sliding friction, restitution, compliance and press rows from `a`, `b` and what the author states of the pair. A number that no side tells, or that both tell differently, is told with the value that is taken.

The law of a pair is written once, in [readMaterialResponse](../../src/internal/loose-simulation/readMaterialResponse.ts), for led bodies and loose parts alike. `strikesOf` in Kinematics keeps the findings with the strike, and `impactsAt` places them. No branch names a material.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

These answers follow from the source.

- Requested work: Reviewed and applied. Only the material law is read. No contact solver, layer or damping ratio is prepared for it. The energy that a measured layer returns is not summed when a rebound is stated.
- Physical response: Reviewed and inapplicable. Properties are read and nothing moves.
- Coupling: Reviewed and inapplicable. One pair is read by itself.
- Collision pruning: Reviewed and inapplicable. No pair is searched.
- Continuous clearance: Reviewed and inapplicable. The law has no time.
- Contact and convergence: Reviewed and inapplicable. Nothing iterates.
- Approximation: Reviewed and applied. Unknown friction counts as 0.5 and unknown restitution as 0, and both are told. Two press tables cannot be given as one, so none is returned and that is told. A restitution below 1/32 with a linear damper is told with the floor at which it is solved.
- Total cost: Reviewed and applied. The work is one reading of both materials and one pass over the rows of at most two measured layers. Going through the whole rule of a simulated contact would add layers, sides and a damping ratio that the answer does not hold.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A direct reading fits, because the answer has a handful of numbers that follow from two materials. There is no cache in this path, so an undone edit gives the first answer and the same ordered findings again.

`src/internal/impact/readResponse.test.ts` compares an edited rule and its undo with a fresh request. The focused case `matches a fresh material after changing and restoring a pair rule` passed.

- satisfied: true

# src/services/AutoMoviePhysicsImpact.ts#AutoMoviePhysicsImpact.weigh

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`@automovie/physics` owns the mass of a link for an impact. The answer is `link.mass` when it is stated, and otherwise the assumption of [assumeLinkMass](../../src/internal/influence/assumeLinkMass.ts) from `link.solids`, the same as in `MassAssuming.assume`. No branch names a subject.

The operation returns no finding. Whether the number is a guess can be read from the input, because only a `link.mass` of `null` is assumed. In Kinematics [impactBody](../../../kinematics/src/internal/strike-resolving/impactBody.ts) names each assumed mass of a body that the impact can move, with a fixed root only those on a free joint, and `writeImpact` returns them as warnings. Bodies that `findMassGroups` takes into a group are told by it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

These answers follow from the source.

- Requested work: Reviewed and applied. A stated mass returns with no solid read. For an unstated one, kilograms, centre and inertia come from one pass over the solids.
- Physical response: Reviewed and inapplicable. A property at rest is read and nothing moves.
- Coupling: Reviewed and inapplicable. Each link is weighed alone.
- Collision pruning: Reviewed and inapplicable. No pair is examined.
- Continuous clearance: Reviewed and inapplicable. The solids are read at rest.
- Contact and convergence: Reviewed and inapplicable. Nothing iterates.
- Approximation: Reviewed and applied. Water and the even ball are assumptions about an unstated quantity. No error bound against the unknown mass exists.
- Total cost: Reviewed and applied. One assumption reads each solid once, as described for `MassAssuming.assume`. Reading the reach and the volume in separate passes would read each solid twice.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call holds no state and no cache, and `assumeLinkMass` is shared with `MassAssuming.assume`. `weigh returns stated link mass verbatim and rescales assumed solid mass across shapes` in `src/services/AutoMoviePhysicsImpact.test.ts` passed in the focused run.

A direct calculation fits, because the mass follows from the link alone. A store that outlives the call would have to compare the same solids to know that they are unchanged, which reads the same points and faces. An undone edit gives the first mass again.

Kinematics does not repeat it within a request. [compileStagingMotion](../../../kinematics/src/internal/staging-playing/compileStagingMotion.ts) and `reportPlayed` bind one `weighRig`, and `impactBody`, `isWeighed` and `massOfRig` take its masses. Without it they fall back to this operation. `pushOfStrike` asks for one sphere, a fixed number of operations for each strike that has to turn a ball. An edited rig is another object and is weighed anew, and the masses go with the request.

- satisfied: true
