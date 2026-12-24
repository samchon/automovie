---
name: dynamics
description: Projects constraints, certifies contact and clearance, calibrates cloth and integrates physical responses.
---

# Dynamics

## Contact and clearance

- A prescribed attachment does not show that friction could carry the load. Judge contact and support separately.
- Check clearance over each [interval](../../../../../.agents/skills/optimization/accuracy.md#check-an-interval), with the surface's own deformation, and check for cloth wholly inside a closed obstacle. Report a proven collision with its pair, time and witnesses beside the motion, which is still drawn.
- Judge a drawn contact by the film tolerance and never by a smaller value than the solver accepts:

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
- Among admitted folds, keep the one from the declared placement, since lower energy alone does not identify it.

## Simulation

- Derive each setting that has a unit, other than a tolerance, from the masses, lengths and time step of the problem.
- Bound a step by the distance at which contact is detected, or it can jump past the contact.
- Evaluate a curved constraint and its gradient at the corrected position. Otherwise every pass projects onto the first tangent plane.
- When a step rounds to zero while a load above its limit remains, report the stall.
- At the first instant of a run, start a loose part at the shape in which it rests on its first holders and supports, or it jerks in the first frames.
- Advance coupled bodies, cloth, fluids and moving colliders in one deterministic step schedule. Report an unresolved contact or inverted element instead of clipping or damping it.
- When an attachment passes to a new support, match the incoming anchor to the outgoing position and velocity.
- Save every state that carries between steps, because a display frame alone cannot resume a run. When a supplied state does not fit its request, report the conflict and go on from its places and speeds alone.
