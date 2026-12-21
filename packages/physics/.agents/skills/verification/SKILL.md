---
name: verification
description: Verifies physical laws, continuous clearance certificates, simulation stability and measured solver cost independently.
---

# Physics verification

Verify every physical solver, contact test and integrator against independent physical laws and measured performance, never by matching a previous buggy trajectory or loosening a physical bound. Follow [unit tests](../../../../../.agents/skills/development/testing/unit.md) for test structure and [measurement](../../../../../.agents/skills/optimization/measurement.md) for timing claims.

## Independent correctness

- Derive expected trajectories, forces, impulses, equilibrium positions and contact reactions from closed forms, energy and momentum conservation, force balance or published reference implementations and tests.
- Challenge continuous clearance and swept-contact services with pairs that clear both endpoints and the midpoint yet collide in between, and with cases whose bound cannot decide the interval; require collision witnesses for the first and undecided verdicts for the second.
- Test contact, friction, support and retention separately so a kinematic touch or temporary pin cannot stand in for frictional load bearing, and require common translation to dissipate zero frictional energy.
- Verify constrained solves against exact projections, active-set additions, rank-deficient or infeasible inputs, curved constraints and stall detection, reporting residuals and termination explicitly.
- Verify cloth, garment barrier, soft-body and fluid services for rest-shape preservation, winding and non-inversion, substep convergence, and invariance under mesh reflection or diagonal flips.
- Verify checkpoint replay against an uninterrupted run over the whole interval, including warm-started contacts, handle counters, ownership changes and refusal of stale or altered checkpoints.

## Work counts and measured performance

- Pair every broadphase, hierarchy, solver or substep optimization with deterministic [work-count guards](../../../../../.agents/skills/development/testing/unit.md#work-count-guards) counting candidate pairs, narrowphase tests, refits, solver iterations and substeps on real workloads.
- Include a case that must skip unnecessary work, a case that must refit or resolve after a state change and an arbitrary seek or repeated query that must perform zero re-preparation.
- Measure preparation, per-step integration, contact query time and peak memory on matched single-stage trials before keeping a store, spatial index or approximation, reporting successes, refusals and timeouts separately.
- Never widen a clearance tolerance, shorten a substep budget silently or skip narrowphase verification to buy speed.
