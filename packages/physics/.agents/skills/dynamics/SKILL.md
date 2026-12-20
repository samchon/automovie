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
| Distinguish touch, support and continuous clearance | [Contact and clearance](contact.md) |
| Integrate bodies, joints and contacts or replay a record | [Simulation](simulation.md) |
