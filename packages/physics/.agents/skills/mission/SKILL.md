---
name: mission
description: Defines physics ownership, exclusions, unified-solver targets, purity and staged-cost strategy.
---

# Physics mission

`@automovie/physics` owns the deterministic physical laws over compiled shapes.

## Ownership and exclusions

- Contact: collision and continuous clearance over time, swept-shape queries, contact mechanics and constrained solves.
- Matter: sheet-on-carrier settling, loose-part simulation, particle and fluid dynamics, and wind and water loads.

| Owner | What belongs to it instead |
| --- | --- |
| `@automovie/geometry` | Static spatial queries, surface binding, static pattern wrapping, closed-form steady stream profiles and static support-load checks |
| `@automovie/kinematics` | Motion compilation and timing |
| `@automovie/film`, `@automovie/compiler` | Placement continuity and holder custody |
| `@automovie/compiler` | Sessions and cross-request stores |

## Boundaries and targets

- State each law under [no subject knowledge](../contracts/clauses.md#no-subject-knowledge) over caller-supplied shapes, masses, joints, materials, contacts and loads, gravity included.
- Give each kind of matter one solver: sheets, cords, volumes and rigid bodies. Wind and water only push on them, except closed-form damped-mode or pendulum lag for declared-lag motion. Reuse that one solver across carried sheets, free-flight impacts and coupled simulations; a garment, rope or wheel is data for it, never a second solver or formula of its own.
- Distinguish target unification from legacy paths: any separate carry solver, undeclared friction default, fixed-metre margin or static skin binding still living here is a migration target (to the one sheet solver or to `@automovie/geometry`), never a capability to extend.
- Never weaken a tolerance, break conservation or add a branch, option or tuned number for one archetype, garment, motion or prop. Take material values from the caller, [tolerances](../dynamics/SKILL.md#contact-and-clearance) from the request, and derive every other number from masses, lengths and time step.
- When matter behaves wrongly, fix what the general solver misreads or which coupling it misses for all matter of that kind. Add a term only when the picture shows it is missing.
- Keep prepared collision, clearance and winding structures strictly request-scoped, with [no module-level cache or `WeakMap`](../../../../../.agents/skills/optimization/reuse.md#decide).
- In shipped source, import implementation code only from the public root of `@automovie/geometry` (never `src/internal/`), and never import or dynamically load `node:` or `three`. `@automovie/compiler` injects its contracts.

## Algorithmic strategy

- [Calculate as little as the picture needs](../../../../../.agents/skills/optimization/work.md#method). Simulate only matter whose motion no declared path, cycle, lag, constraint or channel gives, such as a drawn rope or a falling object, and by the simplest standard method. Solve no lift or thrust that carries a body.
- Separate groups that share only a prescribed support and couple only participants that exchange reactions.
- Prepare collision hierarchies and broadphase frontiers once per request, prune pairs with certified outward-rounded bounds including binary64 error before narrowphase or winding checks, and reuse pair lists or clearance proofs only within certified margins and intervals.
- Evaluate closed forms and analytic derivatives before iterative refinement, and stop at the requested tolerance rather than machine precision.

Prove physical laws, dimensional rescaling, clearance bounds and operation counts under [Verification](../verification/SKILL.md).
