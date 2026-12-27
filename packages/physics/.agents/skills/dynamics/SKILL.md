---
name: dynamics
description: Projects constraints, checks contact and clearance, calibrates cloth and lets loose matter follow or simulates it.
---

# Dynamics

## Contact and clearance

- Never report a prescribed attachment as proof that friction carries the load.
- Prepare collision hierarchies and broadphase frontiers once per request, and defer exact winding or inside-outside checks until a certified bound cannot exclude the pair.
- [Reuse a clearance proof](../../../../../.agents/skills/optimization/work.md#demand) for the same moving surfaces only over the interval it covers and for a gap it proves. A bound that excludes contact supplies no exact distance.
- Check a requested clearance under the [accuracy rules](../../../../../.agents/skills/optimization/accuracy.md#check-an-interval), with the surface's own deformation, and check for cloth wholly inside a closed obstacle. Report a collision with its pair, time and witnesses, and never relax a requested tolerance or drop an active contact to clear a failure.
- Judge a drawn contact by the tolerance the solver accepts, taken from the request or, without one, from this table:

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
- Use one set of measured coefficients for every piece cut from the same fabric. Keep its thickness apart from any added collision clearance, and its limit of extension apart from a delivery threshold.
- Settle layers one after the other, inner first, each finished one leading the next. Check a sheet against itself only where that is stated.
- Take a reported force or support from the contacts of the delivered state.
- Without calibrated material response and contact forces, leave pressure unverified.

## Loose parts that follow

- Let hair, a tail or a hem follow what carries it by a lag, its own or else that of a pendulum of its length, and turn the way it hangs by weight, wind and water.
- Simulate a loose part only where its author asks: by its name, or by a statement that holds it at a frame, pushes it by a force or cuts it.
- Let every other part that nothing holds stand on the root of its body in the shape in which it rests, and let loose joints be led like all others. Report a part only where its body comes free of everything that carried it, because its softness is then seen.
- Decide this from the statements and never from the movement, so that a part is moved in one way through all of its life.

## Simulation

- Fix the number of steps for each simulation interval from the [motion and its tolerance](../../../../../.agents/skills/optimization/work.md#stage). Never halve a step to reach an error. In each step find touches among all pairs that can meet within it. Keep a list for further steps only while its margin covers the way since. Report what a step passed over.
- Evaluate a curved constraint and its gradient at the corrected position. Otherwise every pass projects onto the first tangent plane.
- Settle a loose part once on its holders and supports, keep that shape with the asset and start each run from it, or the part jerks in the first frames. Settle it anew for a run only where the author asks.
- Advance coupled bodies, cloth and moving colliders in one deterministic step schedule. Report an unresolved contact or inverted element instead of clipping or damping it.
- [Separate groups](../../../../../.agents/skills/optimization/work.md#demand) that share only a prescribed support. Join them when a reaction can pass between them.
- Solve the contacts, friction, joints and holds that act on one body together, because a repair of one alone breaks the next. Within one solve, the order of the parts may change the answer by no more than the tolerance.
- When an attachment passes to a new support, match the incoming anchor to the outgoing position and velocity.
- Save every state that carries between steps, because a display frame alone cannot resume a run. When a supplied state does not fit its request, report the conflict and go on from its places and speeds alone.
