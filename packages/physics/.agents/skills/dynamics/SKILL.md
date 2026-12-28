---
name: dynamics
description: Projects constraints, checks contact and clearance, calibrates cloth and lets loose matter follow or simulates it.
---

# Dynamics

## Contact and clearance

- Never report a prescribed attachment as proof that friction carries the load.
- Prepare collision hierarchies and broadphase frontiers once per request for the required bodies. Reject a pair only when an outward-rounded bound including binary64 error excludes contact over the whole interval. Defer winding and inside tests until that bound cannot decide.
- [Reuse a clearance proof](../../../../../.agents/skills/optimization/work.md#demand) for the same moving surfaces only over the interval it covers and for a gap it proves. A bound that excludes contact supplies no exact distance.
- Check requested clearance under the [accuracy rules](../../../../../.agents/skills/optimization/accuracy.md#check-an-interval), including surface deformation and cloth wholly inside a closed obstacle. Report each collision's pair, time and witnesses. Never relax a requested tolerance or drop an active contact to clear a failure.
- Judge drawn contacts by the solver's tolerance. Use each default below only when the request omits that quantity. Never add the detection offset to the allowed penetration.

| Quantity | Value | Applies to | Source |
| --- | --- | --- | --- |
| Accepted penetration of rigid bodies | 0.02 m | Depth below which no correction is made | Jolt Physics `PhysicsSettings::mPenetrationSlop` |
| Accepted penetration of a whole body on its support | 0.001 m | A planned contact at rest | Drake `MultibodyPlantConfig::penetration_allowance` |
| Contact site on its surface | 0.01 m times the scale of the placed body | The distance at which the site counts as resting | O3DE EMotionFX `BlendTreeFootIKNode::s_surfaceThreshold` |
| Distance at which contact is detected | 0.02 times the typical length of the bodies, added for both shapes | Generating contacts before they touch | PhysX `PxShape::setContactOffset` |

## Cloth

- Take rest lengths, angles and areas from the flat panel. A stretched pose taken as rest erases preload.
- Weld stitched corners that move together, and keep coincident unjoined layers separate. Count mass once per layer.
- Measure strain on whole faces, because a face can fail while every edge passes.
- Use one set of measured coefficients for every piece cut from the same fabric. Keep its thickness apart from any added collision clearance, and its limit of extension apart from a delivery threshold. Express a carried or worn sheet through the one sheet solver from caller-supplied fabric properties, never through a separate carry solver or undeclared friction defaults.
- Settle layers one after the other, inner first, each finished one leading the next. Check a sheet against itself only where that is stated.
- Take a reported force or support from the contacts of the delivered state.
- Without calibrated material response and contact forces, leave pressure unverified.

## Loose parts that follow

- Let loose parts follow their carriers with their own lag. If unspecified, use the lag of a pendulum of the same length. Orient each by weight, wind and water.
- Simulate a loose part only if the author requests it by name or declares a statement that holds it at a frame, applies a force to it or cuts it.
- Keep every other unheld part in its rest shape on the body root. Drive loose joints like other joints. Report a part only when its body comes free of all carriers, because its softness then shows.
- Choose how each part moves from its statements alone. Keep that method throughout its life, regardless of movement.

## Simulation

- Fix the step count for each simulation interval from the [motion and its tolerance](../../../../../.agents/skills/optimization/work.md#stage). Never halve a step to meet an error target. Check all pairs that can touch within each step. Reuse a pair list only while its margin covers motion since creation. Report what the step skipped.
- Evaluate a curved constraint and its gradient at the corrected position. Otherwise every pass projects onto the first tangent plane.
- Settle a loose part once on its holders and supports. Save the shape with the asset and start each run from it to prevent initial jerks. Resettle for a run only at the author's request.
- Advance coupled bodies, cloth and moving colliders in one deterministic step schedule. Report an unresolved contact or inverted element instead of clipping or damping it.
- Separate groups sharing only a prescribed support. Couple them when a reaction can pass between them.
- Solve the contacts, friction, joints and holds that act on one body together, because a repair of one alone breaks the next. Within one solve, the order of the parts may change the answer by no more than the tolerance.
- When an attachment passes to a new support, match the incoming anchor to the outgoing position and velocity.
- Save all state carried between steps. A display frame alone cannot resume a run. If a supplied state conflicts with the request, report the conflict and continue from its positions and speeds alone.
