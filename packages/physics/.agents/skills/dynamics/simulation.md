# Simulation

## Integrate

Step position-based dynamics in substeps of length $h$. A positional correction $\Delta x$ and a multiplier $\lambda$ along a constraint normal $n$ stand for an acceleration and a force (Müller, Macklin, Chentanez, Jeschke and Kim 2020, §3.3):

```math
a=\frac{\Delta x}{h^{2}},\qquad f=\frac{\lambda n}{h^{2}}.
```

Convert every physical limit through these relations. A torque cap $\tau$ becomes an impulse cap $\tau h$ over the substep. Fix each substep's mass blocks before projecting its constraints.

Keep cloth, garment barrier, soft-body and fluid coupling inside the same deterministic step schedule. Advance moving colliders and cloth together across each substep. Preserve material rest coordinates. Report any unresolved swept contact or inverted element instead of clipping or damping it.

For a garment passed to a new support, match the incoming anchor to the outgoing position and velocity. Preserve particle state through release.

Start each cloth time step from the last accepted pose and its velocities. Move the skin and the held band over the same interval. Then check contact along the delivered interpolation, including the straight segment when playback is linear.

## Checkpoints

Write the settings, bodies, colliders and joints in creation order, the warm-started contacts and the next handle. Omitting warm contacts or the handle counter makes a resumed run diverge from an uninterrupted one.

The simulation service decides which checkpoint remains valid after an edit. Recompute a supplied record's digest from its own admitted inputs and integrator version. Reject the record on a mismatch. Compare the inputs that affect the prefix, including the initial state and step schedule. Resume from the last verified checkpoint and integrate the remainder. Start at the first step if no prefix qualifies.
