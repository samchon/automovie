# Contact and clearance

Separate proximity, contact and support. A prescribed attachment does not establish that friction could sustain the load, and a symmetric pose does not establish how two supports share it.

Check clearance over each [interval](../../../../../.agents/skills/optimization/accuracy.md#check-an-interval), with the surface's own deformation. Report a proven collision with its pair, time and witnesses beside the motion, which is still drawn. Test cloth edges against triangle interiors, and check for cloth wholly inside a closed obstacle.

Reuse a set of candidate pairs only while its widened bounds still contain every collider. After a failed sweep, go on from the last certified state and count the attempt against the same solve budget.

## Respond to a moving surface

Resolve an impact response relative to the surface velocity at the contact point, then add that velocity back. A speed bound alone cannot supply the velocity.

## Contact tolerances

| Quantity | Value | Applies to | Source |
| --- | --- | --- | --- |
| Accepted penetration of rigid bodies | 0.02 m | Depth below which no correction is made | Jolt Physics `PhysicsSettings::mPenetrationSlop` |
| Accepted penetration of a whole body on its support | 0.001 m | A planned contact at rest | Drake `MultibodyPlantConfig::penetration_allowance` |
| Contact site on its surface | 0.01 m times the scale of the placed body | The distance at which the site counts as resting | O3DE EMotionFX `BlendTreeFootIKNode::s_surfaceThreshold` |
| Distance at which contact is detected | 0.02 times the typical length of the bodies, added for both shapes | Generating contacts before they touch | PhysX `PxShape::setContactOffset` |

The accepted penetration of rigid bodies states where a correction starts, not how exact a drawn contact looks. Judge a drawn contact by the film tolerance and never by a smaller value than the solver accepts.
