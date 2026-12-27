---
name: verification
description: Verifies physical laws, clearance, simulation stability and measured solver cost independently.
---

# Physics verification

- Rescale the units of length, mass and time in every input of a case, tolerances included, and require each result to rescale by its own units. A larger deviation than rounding allows reveals an undeclared constant.
- Challenge a requested proof of clearance with a pair that clears both endpoints and the midpoint yet collides in between, then with a pair whose bounds cannot decide. Check a lower bound against an independently known gap near the limit, also after a common translation far from the origin.
- Require common translation to dissipate no frictional energy.
- Require of cloth and soft bodies that more steps change no visible form, and invariance under mesh reflection or diagonal flips.
- Compare a run that goes on from the end of another with one uninterrupted run over the whole interval, including ownership changes and a start state that does not fit the request.
- Guard prepared broadphase frontiers and deferred winding queries with deterministic [work-count guards](../../../../../.agents/skills/development/testing/unit.md#work-count-guards) rather than wall-clock timers, confirming pruned pairs skip narrowphase and winding probes.
- Measure preparation, integration, contact queries and peak memory as separate [matched trials](../../../../../test/.agents/skills/benchmarks/SKILL.md).
