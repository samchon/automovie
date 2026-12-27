---
name: verification
description: Verifies physical laws, clearance, simulation stability and measured solver cost independently.
---

# Physics verification

- Rescale the units of length, mass and time in every input of a case, tolerances included, and require each result to rescale by its own units. A larger deviation than rounding allows reveals an undeclared constant.
- Challenge a requested proof of clearance with a pair that clears both endpoints and the midpoint yet collides in between, then with a pair whose bounds cannot decide. Check a lower bound against an independently known gap near the limit, also after a common translation far from the origin.
- Require common translation to dissipate no frictional energy.
- For cloth and soft bodies, require no visible change with more steps and invariance under mesh reflection or diagonal flips.
- Compare a resumed run with an uninterrupted run over the same interval. Include ownership changes and an initial state that conflicts with the request.
- Use deterministic [work-count guards](../../../../../.agents/skills/development/testing/unit.md#work-count-guards) for prepared broadphase frontiers and deferred winding queries. Never use wall-clock timers for these checks. Verify that pruned pairs skip narrowphase and winding probes.
- Measure preparation, integration, contact queries and peak memory as separate [matched trials](../../../../../test/.agents/skills/benchmarks/SKILL.md).
