# src/services/AutoMoviePhysicsFluidDrag.ts#AutoMoviePhysicsFluidDrag.measureArea

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/fluid-drag/measureLinksDragArea.ts` gives the drag coefficient times the area in square metres that links at rest show to a stream (Munson et al., chapter 9, equation 9.21). It takes the projection of the fluid law in simulations from `src/internal/influence/showSolid.ts`. The area and its findings come from the caller's links, frames, direction and flow, and no branch knows a particular body.

Physics owns wind and water loads, and the area is the part of the load that the shape gives. `normalizeLinks` divides a measured drag by it for `modelRig.ts` in Kinematics. `packages/kinematics/src/internal/rig-making/modelLeaves.ts` also uses it to include a beam’s declared leaf area along the bending direction when the rig lacks a measured drag.

`src/services/AutoMoviePhysicsFluidDrag.test.ts#matches the push of unit pressure on a compound link after a solid edit and undo` compares a plate and a sphere with their analytic areas and the force from `AutoMoviePhysicsInfluencePreparing.prepare` in inviscid flow at one pascal. The focused case passed before and after changing and restoring the sphere radius.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. A direction without a length ends the call before any solid is read, and a link without a solid is skipped before its frame is asked. `showSolid.ts` skips volume integration. It still finds the bounds of a mesh while summing its faces, including its box centre and half extents. The projection uses only the areas and axes.
- Physical response: Reviewed and applied. The area is a closed form and starts no simulation.
- Coupling: Reviewed and inapplicable. Links at rest are summed and do not react.
- Collision pruning: Reviewed and inapplicable. There are no candidate pairs.
- Continuous clearance: Reviewed and inapplicable. One pose is read.
- Contact and convergence: Reviewed and inapplicable. There are no solver rounds.
- Approximation: Reviewed. The source law is the projection by which `prepareFluidLaw.ts` pushes the same solids, the ellipsoid through the three areas along the axes, and it is evaluated as it is. So what a body is measured to show is what a simulation pushes. With `L` for the area that it counts, the true outline is never greater than `√3 L`, for any shape and for all links together, because an outline is no greater than the faces that look against the stream. `L` is never greater than the greatest area along an own axis. The projection is exact for balls and along the own axes of convex solids. The outline of a box is 1 to `√3` times `L`, and that of a cylinder or a capsule 1 to `√2` times. The outline can be smaller than `L` by any factor for a thin sheet across its own axes, for walls behind walls and for solids in the shade of others, and the JSDoc states that no bound is claimed there. "shows no less than the outline over the root of 3 and no more than the greatest area along an own axis" in `src/services/AutoMoviePhysicsFluidDrag.test.ts` compares the bounds with closed outlines. The focused outline check passed. `measureLinksDragArea.ts` uses Geometry’s scaled `hypot` for the three components because a representable projection can have an unrepresentable square.
- Total cost: Reviewed and applied. For `l` links, `s` solids and `t` triangles, each is visited once. Measuring the volume and the middle too would visit the triangles for each of them. "reads %i unframed links once and refuses partial normalization" in `src/services/AutoMoviePhysicsFluidDrag.test.ts` counts the links at two sizes, and the counts of solids and triangles are read from the source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Direct calculation is justified, because a rig is measured once. The direction is normalized once, the projection has one owner, and an assumed drag is told once for all links. Nothing is retained, so a call after an edit or its undo reads the links and frames as they then are.

"reports failed projections in order and restores normalized drag after frame edits" compares missing frames, a direction without a length and the restored input with fresh calls. The focused frame case passed. The compound-link test also changes the radius of one solid and restores it.

- satisfied: true

# src/services/AutoMoviePhysicsFluidDrag.ts#AutoMoviePhysicsFluidDrag.normalizeLinks

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/fluid-drag/normalizeLinksDrag.ts` lays a drag that was measured on a whole body on the links, by one multiplier that gives the same drag from the measured side. Lift and settling stay as they are. A single ball needs no direction. No branch knows a particular body.

A stated drag that cannot be laid on the links leaves them unchanged and is reported: numbers without a meaning, a missing direction, no shown area and a multiplier that overflows as warnings, and what the measurement could not read as its own errors.

The multiplier undoes the projection of the fluid law, so it belongs beside that law in Physics. `modelRig.ts` in Kinematics gives the links of any model and adds each finding to the report of the rig. No other source there warns of a lost drag, so each cause is told once.

"warns once of each reason for which a stated drag is not laid on the links" in `src/services/AutoMoviePhysicsFluidDrag.test.ts` passed for invalid inputs, a missing direction, no projected area and overflow.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. Without a drag, with numbers without a meaning or without a direction, nothing is measured. Otherwise the area is measured once with a multiplier of one.
- Physical response: Reviewed and applied. The multiplier is a ratio and starts no simulation.
- Coupling: Reviewed and inapplicable. No body reacts to another.
- Collision pruning: Reviewed and inapplicable. There are no candidate pairs.
- Continuous clearance: Reviewed and inapplicable. One pose is read.
- Contact and convergence: Reviewed and inapplicable. There are no solver rounds.
- Approximation: Reviewed. The shown area is divided out by the same projection that the simulation multiplies in, so on the axis of the measurement the drag is the stated one apart from rounding, whatever the projection makes of the outline. "matches whole-body measured drag from both directions along the measurement axis" compares both ways within 1e-9. From other sides the drag follows the projection of `measureArea`. `normalizeLinksDrag.ts` divides the larger factor first if the product overflows and the smaller first if it is subnormal or zero. A positive ratio that rounds to zero leaves the links unchanged with a warning. "keeps the projected area and multiplier at a length scale of 2^%i" passed for side lengths 2^300 and 2^-300. "reports an unrepresentable positive multiplier without cancelling drag" also passed.
- Total cost: Reviewed and applied. One measurement and one pass over the links are needed. A multiplier found for each of `l` links by its own measurement of the body would measure `l` times. "reads %i unframed links once and refuses partial normalization" counts the visits when it fails, and "measures %i framed links once for all multipliers" compares eight and sixteen frame reads with 64 and 256 when the whole measurement is repeated for each link. Both sizes passed. An invalid coefficient caused zero frame reads.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One area serves all links, and unchanged links are shared. Nothing is retained, and the findings of the measurement are handed on in their order.

"reports failed projections in order and restores normalized drag after frame edits" compares findings and links after an edit and its undo with a fresh measurement. "preserves existing flow lift and settles fields and leaves links unchanged on invalid drag inputs" covers the unchanged fields. The focused checks passed. The order of findings through `modelRig` after an edit and its undo remains unverified.

- satisfied: true

# src/services/AutoMoviePhysicsFluidDrag.ts#AutoMoviePhysicsFluidDrag.INormalizeProps.report

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The caller's callback receives why a stated drag is not laid on the links, so that `normalizeLinks` can return plain links. It receives the errors and then the warnings of the measurement, or one warning for a reason that `normalizeLinksDrag.ts` finds itself. `modelRig.ts` passes a callback that appends to the report of any rig.

"warns once of each reason for which a stated drag is not laid on the links" captures the warnings for a missing direction, no shown area, numbers without a meaning and an overflowing multiplier. The focused checks passed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested work: Reviewed and applied. It is called once for each finding and never for a drag that is laid on the links, since the measurement states its multiplier and so assumes none. "reports failed projections in order and restores normalized drag after frame edits" compares its calls with the errors of a fresh measurement and expects none after the undo.
- Physical response: Reviewed and inapplicable. It carries a finding.
- Coupling: Reviewed and inapplicable. It carries a finding.
- Collision pruning: Reviewed and inapplicable. It carries a finding.
- Continuous clearance: Reviewed and inapplicable. It carries a finding.
- Contact and convergence: Reviewed and inapplicable. It carries a finding.
- Approximation: Reviewed and inapplicable. The findings of the measurement are passed on as they are.
- Total cost: Reviewed and applied. For `k` findings the work is `k` calls. Without a callback a reason of `normalizeLinksDrag.ts` makes no finding at all, and only the measurement makes its own. Measuring again to learn the reasons would double the measurement. The counts are read from the source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Findings of the measurement are passed on without a copy or a second check, and nothing is retained, so each call reports for its own input alone.

"reports failed projections in order and restores normalized drag after frame edits" covers their order across an edit and its undo. The focused check passed.

- satisfied: true
