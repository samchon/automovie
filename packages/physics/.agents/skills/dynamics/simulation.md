# Simulation

## Integrate

In a position-based solve with substeps of length $h$, a positional correction $\Delta x$ and a multiplier $\lambda$ along a constraint normal $n$ stand for an acceleration and a force (Müller, Macklin, Chentanez, Jeschke and Kim 2020, §3.3):

```math
a=\frac{\Delta x}{h^{2}},\qquad f=\frac{\lambda n}{h^{2}}.
```

Convert every physical limit through these relations. A torque cap $\tau$ becomes an impulse cap $\tau h$ over the substep. Fix each substep's mass blocks before projecting its constraints.

Keep coupled bodies, cloth, fluids and their contacts inside the same deterministic step schedule. Start each step from the last accepted positions and velocities. Advance moving colliders together with what they touch across each substep. Preserve material rest coordinates. Report any unresolved swept contact or inverted element instead of clipping or damping it.

When an attachment passes to a new support, match the incoming anchor to the outgoing position and velocity. Preserve the state of the attached body or cloth through release.

## Checkpoints

Save every state that carries between steps, such as velocities and contact state. A display frame alone cannot resume a run.

Resume from the last checkpoint whose [key](../../../../../.agents/skills/optimization/reuse.md#key) covers the inputs that affect its prefix, including the initial state and step schedule, and integrate the remainder. Start at the first step if no checkpoint qualifies. When a supplied state does not fit its request, report the conflict and go on from its places and speeds alone.
