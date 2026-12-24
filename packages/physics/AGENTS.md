# Physics

`@automovie/physics` owns physical laws, collision and clearance over time, contact mechanics, constrained solves, the matter of cloth, cords and soft bodies, and the push of wind and water over compiled shapes. Static narrowphase queries belong to `@automovie/geometry`, timing to `@automovie/kinematics`, and sessions and stores to `@automovie/compiler`.

| Task | Skill |
| --- | --- |
| Write or change a service or public function, or its evidence statement | [Contracts](.agents/skills/contracts/SKILL.md) |
| Project constraints, check contact and clearance, calibrate cloth, or let a loose part follow or simulate it | [Dynamics](.agents/skills/dynamics/SKILL.md) |
| Verify laws, clearance, stability or solver cost | [Verification](.agents/skills/verification/SKILL.md) |
| Certify signs or roots, or solve a linear system | [Numerics](../geometry/.agents/skills/numerics/SKILL.md) |

[State each law](.agents/skills/contracts/clauses.md#no-subject-knowledge) over shapes, masses, joints, materials, contacts and loads that the caller supplies, gravity included.

- Give each kind of matter one solver: sheets, cords, volumes and rigid bodies. Wind and water only push on them. A garment, a rope or a wheel is data for it, never a formula of its own.
- [Calculate as little as the picture needs](../../.agents/skills/optimization/work.md#method). Simulate only matter whose look no declared path, cycle, lag, constraint or channel gives, such as a rope that a hand draws or a thing that falls, and by the simplest standard method. Solve no lift or thrust that carries a body.
- Never add a branch, option or tuned number that one garment, prop or fall needs. Take a material number from the caller, a [tolerance](.agents/skills/dynamics/SKILL.md#contact-and-clearance) from the request, and derive every other number from the masses, lengths and time step.
- When matter looks wrong, find what the general solver misreads or which coupling it misses, and correct it for all matter of that kind. Add a term only when the picture shows that it is missing.
- In shipped source, import implementation code only from the public root of `@automovie/geometry`, and no `node:` module or `three`. `@automovie/compiler` injects its contracts.
