---
name: dynamics
description: Projects constraints, certifies contact and clearance and integrates physical responses as reusable kernels.
---

# Dynamics

A registered physics service owns every physical solve, including contact and joint constraints. Kinematics' timing services own timing.

Return the achieved state, residuals, witnesses and termination as data. The owning compiler service reports a clamp, joint limit or exhausted budget and applies only a [declared recovery](../../../../interface/.agents/skills/findings/SKILL.md#causes). A consumer cannot infer success from the presence of a pose.

| Task | Read |
| --- | --- |
| Minimize a residual or energy, or project onto constraints | [Constrained solves](constraints.md) |
| Distinguish touch, support, garment barrier contact and continuous clearance | [Contact and clearance](contact.md) |
| Integrate rigid bodies, cloth, soft bodies, fluids or replay a checkpointed record | [Simulation](simulation.md) |
