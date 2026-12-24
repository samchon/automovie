# Contact and clearance

Separate proximity, contact and support. A prescribed attachment can keep surfaces together without establishing that friction could sustain the load.

## What the observation establishes

Identify the two material regions, the frame of the measurement and the interval it covers. Interpret separation, relative motion and transmitted load independently. Keep an absent load distinct from a measured force. A symmetric pose alone cannot establish how two supports share a load. Preserve an existing load distribution unless a declared change of contact or a governing law changes it.

## What the interval establishes

Check continuous clearance under [Keep the accuracy](../../../../../.agents/skills/optimization/accuracy.md#check-an-interval). Count a surface's deformation as part of its motion. Report a proven collision with its pair, time and witnesses beside the motion, which is still drawn.

## Check cloth contact

Test cloth edges against opposing triangle interiors, even when every vertex clears the surface. Check for cloth wholly inside a closed obstacle.

On a failed sweep, go on from the last certified state without the rejected momentum, play the best state reached and report what stays undecided. Count each attempt against the same solve budget.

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
