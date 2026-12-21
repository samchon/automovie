---
name: verification
description: Verifies physical laws, continuous clearance certificates, simulation stability and measured solver cost independently.
---

# Physics verification

Follow [unit tests](../../../../../.agents/skills/development/testing/unit.md) for test structure and [measurement](../../../../../.agents/skills/optimization/measurement.md) for timing claims.

## Independent correctness

- Derive expected trajectories, forces, impulses, equilibrium positions and contact reactions from closed forms, energy and momentum conservation, force balance or published reference implementations and tests.
- Challenge continuous clearance and swept-contact services with a pair that clears both endpoints and the midpoint yet collides in between. Require a collision witness. Then supply a pair whose bounds cannot decide the interval and require an undecided verdict.
- Test contact, friction, support and retention separately under [contact and clearance](../dynamics/contact.md), and require common translation to dissipate zero frictional energy.
- Verify constrained solves against exact projections, active-set additions, rank-deficient or infeasible inputs, curved constraints and stall detection, reporting residuals and termination explicitly.
- Verify cloth, garment barrier, soft-body and fluid services for rest-shape preservation, winding and non-inversion, substep convergence, and invariance under mesh reflection or diagonal flips.
- Verify checkpoint replay against an uninterrupted run over the whole interval, including warm-started contacts, handle counters, ownership changes and refusal of stale or altered checkpoints.

## Work counts and measured performance

- Pair every broadphase, hierarchy, solver or substep optimization with deterministic [work-count guards](../../../../../.agents/skills/development/testing/unit.md#work-count-guards) counting candidate pairs, narrowphase tests, refits, solver iterations and substeps on real workloads.
- Measure preparation, per-step integration, contact query time and peak memory as separate [matched single-stage trials](../../../../../test/.agents/skills/benchmarks/SKILL.md).
