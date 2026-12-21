---
name: dynamics
description: Solves kinematic chains and constrained systems and integrates physical responses as reusable kernels.
---

# Dynamics

The compiler owns every physical solve, including contact, timing and joint constraints that take only one arithmetic operation. Check the requested physical outcome and the solver's assumptions against the source implementation and its tests.

Return the achieved state, residuals and termination as data. The owning compiler service reports a clamp, joint limit or exhausted budget and applies only a recovery authorized by the contract. A consumer cannot infer success from the presence of a pose.

| Task | Read |
| --- | --- |
| Solve a chain in closed form or apply joint ranges | [Kinematics](kinematics.md) |
| Minimize a residual or energy, or project onto constraints | [Constrained solves](constraints.md) |
| Distinguish touch, support, garment barrier contact and continuous clearance | [Contact and clearance](contact.md) |
| Integrate rigid bodies, cloth, soft bodies, fluids or replay a checkpointed record | [Simulation](simulation.md) |
| Verify physical laws, counterexamples and measured solver cost | [Verification](../verification/SKILL.md) |
