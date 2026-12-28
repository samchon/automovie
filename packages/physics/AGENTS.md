# Physics

`@automovie/physics` owns the deterministic physical laws over compiled shapes.

- Contact: collision and continuous clearance over time, swept-shape queries, contact mechanics and constrained solves
- Matter: sheet-on-carrier settling, loose-part simulation, particle and fluid dynamics, and wind and water loads

| Owner | What belongs to it instead |
| --- | --- |
| `@automovie/geometry` | Static spatial queries, surface binding, static pattern wrapping, closed-form steady stream profiles and static support-load checks |
| `@automovie/kinematics` | Motion compilation and timing |
| `@automovie/film`, `@automovie/compiler` | Placement continuity and holder custody |
| `@automovie/compiler` | Sessions and cross-request stores |

| Task | Skill |
| --- | --- |
| Write or change a service or public function, or its evidence statement | [Contracts](.agents/skills/contracts/SKILL.md) |
| Project constraints, check contact and clearance, calibrate cloth, or let a loose part follow or simulate it | [Dynamics](.agents/skills/dynamics/SKILL.md) |
| Verify laws, clearance, stability or solver cost | [Verification](.agents/skills/verification/SKILL.md) |
| Certify signs or roots, or solve a linear system | [Numerics](../geometry/.agents/skills/numerics/SKILL.md) |

[State each law](.agents/skills/contracts/clauses.md#no-subject-knowledge) over shapes, masses, joints, materials, contacts and loads supplied by the caller, gravity included.

- Give each kind of matter one solver: sheets, cords, volumes and rigid bodies. Wind and water only push on them, except closed-form damped-mode or pendulum lag for declared-lag motion. Reuse that one solver across carried sheets, free-flight impacts and coupled simulations; a garment, rope or wheel is data for it, never a second solver or formula of its own.
- [Calculate as little as the picture needs](../../.agents/skills/optimization/work.md#method). Simulate only matter whose motion no declared path, cycle, lag, constraint or channel gives, such as a drawn rope or a falling object, and by the simplest standard method. Solve no lift or thrust that carries a body.
- Never weaken a tolerance, break conservation or add a branch, option or tuned number for one archetype, garment, motion or prop. Take material values from the caller, [tolerances](.agents/skills/dynamics/SKILL.md#contact-and-clearance) from the request, and derive every other number from masses, lengths and time step.
- When matter behaves wrongly, fix what the general solver misreads or which coupling it misses for all matter of that kind. Add a term only when the picture shows it is missing.
- Keep prepared collision, clearance and winding structures strictly request-scoped, with [no module-level cache or `WeakMap`](../../.agents/skills/optimization/reuse.md#decide).
- In shipped source, import implementation code only from the public root of `@automovie/geometry` (never `src/internal/`), and never import or dynamically load a `node:` module or `three`. `@automovie/compiler` injects its contracts.
