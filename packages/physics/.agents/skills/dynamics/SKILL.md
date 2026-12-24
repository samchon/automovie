---
name: dynamics
description: Projects constraints, certifies contact and clearance, calibrates cloth and integrates physical responses.
---

# Dynamics

Return the achieved state, residuals and witnesses with each result. Apply only a [declared alternative](../../../../interface/.agents/skills/findings/SKILL.md#causes).

| Task | Read |
| --- | --- |
| Minimize a residual or energy, or project onto constraints | [Constrained solves](constraints.md) |
| Separate proximity, contact and support, check continuous clearance or cloth contact, respond to a moving surface, or choose a contact tolerance | [Contact and clearance](contact.md) |
| Measure cloth strain or calibrate a cloth material law | [Cloth material](cloth.md) |
| Integrate rigid bodies, cloth, soft bodies or fluids, pass an attachment to a new support, or resume from a checkpoint | [Simulation](simulation.md) |
