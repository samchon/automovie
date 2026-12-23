---
name: verification
description: Verifies physical laws, continuous clearance certificates, simulation stability and measured solver cost independently.
---

# Physics verification

Follow [unit tests](../../../../../.agents/skills/development/testing/unit.md) for test structure and [measurement](../../../../../.agents/skills/optimization/measurement.md) for timing claims.

## Independent correctness

- Derive expected trajectories, forces, impulses, equilibrium positions and contact reactions under [expectations](../../../../../.agents/skills/development/testing/unit.md#expectations).
- Rescale the units of length, mass and time in every input of a case, tolerances included, and require each result to rescale by its own units. A larger deviation than rounding allows reveals an undeclared constant.
- Run each law that reads joints or contacts on bodies that differ in joint count, shape and number of contacts.
- Challenge continuous clearance and swept-contact services with a pair that clears both endpoints and the midpoint yet collides in between. Require a collision witness. Then supply a pair whose bounds cannot decide the interval and require an undecided verdict.
- Test contact, friction, support and retention separately under [contact and clearance](../dynamics/contact.md), and require common translation to dissipate zero frictional energy.
- Verify constrained solves against exact projections, active-set additions, rank-deficient or infeasible inputs, curved constraints and stall detection, reporting residuals and termination explicitly.
- Verify cloth, soft-body and fluid services for rest-shape preservation, winding and non-inversion, substep convergence, and invariance under mesh reflection or diagonal flips.
- Verify checkpoint replay against an uninterrupted run over the whole interval, including ownership changes and refusal of stale or altered checkpoints.

## Work counts and measured performance

- Count candidate pairs, narrowphase tests, refits, solver iterations and substeps in [work-count guards](../../../../../.agents/skills/development/testing/unit.md#work-count-guards) on real workloads.
- Measure preparation, per-step integration, contact query time and peak memory as separate [matched single-stage trials](../../../../../test/.agents/skills/benchmarks/SKILL.md).
