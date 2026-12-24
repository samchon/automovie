---
name: verification
description: Verifies physical laws, continuous clearance certificates, simulation stability and measured solver cost independently.
---

# Physics verification

- Rescale the units of length, mass and time in every input of a case, tolerances included, and require each result to rescale by its own units. A larger deviation than rounding allows reveals an undeclared constant.
- Challenge continuous clearance with a pair that clears both endpoints and the midpoint yet collides in between, then with a pair whose bounds cannot decide.
- Test contact, friction, support and retention separately, and require common translation to dissipate no frictional energy.
- Test constrained solves on rank-deficient, infeasible, curved and stalled cases, with the residual and the reason the solve stopped beside the state reached.
- Require of cloth, soft bodies and fluids rest-shape preservation, non-inversion, substep convergence, and invariance under mesh reflection or diagonal flips.
- Compare a checkpoint replay with an uninterrupted run over the whole interval, including ownership changes and a stale checkpoint.
- Measure preparation, integration, contact queries and peak memory as separate [matched trials](../../../../../test/.agents/skills/benchmarks/SKILL.md).
