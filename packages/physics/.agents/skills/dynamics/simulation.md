# Simulation

## Solve the constraints

Solve under [Solve and search](../../../../../.agents/skills/optimization/solving.md).

- Derive each setting that has a unit, other than a tolerance, from the masses, lengths and time step of the problem.
- Bound a step by the distance at which contact is detected, or it can jump past the contact.
- Start each solve from the unprojected input, because projecting a corrected point gives the closest point to the correction.
- Visit every constraint again before accepting, because a correction can violate a neighbour.
- When a step rounds to zero while a load above its limit remains, report the stall.

## Integrate

Convert every physical limit to the substep's units. In a position-based solve, the force is the multiplier divided by the squared substep, and a torque cap becomes an impulse cap when multiplied by the substep (Müller, Macklin, Chentanez, Jeschke and Kim 2020, §3.3).

Advance coupled bodies, cloth, fluids and their contacts in one deterministic step schedule. Report an unresolved swept contact or inverted element instead of clipping or damping it.

When an attachment passes to a new support, match the incoming anchor to the outgoing position and velocity.

## Checkpoints

Save every state that carries between steps, because a display frame alone cannot resume a run. Resume from the last checkpoint whose [key](../../../../../.agents/skills/optimization/reuse.md#key) covers its prefix. When a supplied state does not fit its request, report the conflict and go on from its places and speeds alone.
