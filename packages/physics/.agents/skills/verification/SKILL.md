---
name: verification
description: Verifies physical laws, dimensional scaling, clearance stability and measured solver operation counts independently.
---

# Physics verification

- Rescale the units of length, mass and time in every input of a case, tolerances included, and require each result to rescale by its own units. A larger deviation than rounding allows reveals an undeclared constant.
- Challenge a requested proof of clearance with a pair that clears both endpoints and the midpoint yet collides in between, then with a pair whose bounds cannot decide. Check a lower bound against an independently known gap near the limit, also after a common translation far from the origin.
- Require common translation to dissipate no frictional energy.
- For cloth and soft bodies, require no visible change with more steps and invariance under mesh reflection or diagonal flips.
- Compare a resumed run with an uninterrupted run over the same interval. Include ownership changes and an initial state that conflicts with the request.
- Prove planning, coupling, pruning and solver cost with permanent [work-count guards](../../../../../.agents/skills/development/testing/unit.md#work-count-guards) under [measurement rules](../../../../../.agents/skills/optimization/measurement.md#judge-the-change): count candidate pairs, broadphase visits, narrowphase and winding probes, solver rounds, coupled island counts and sizes, allocations and simulation starts (requiring zero simulation starts when a declared path or closed form suffices). Include a control that fails on the unoptimized path, run no local wall-clock benchmark or timing, and report any unverified time gain as not proven.
