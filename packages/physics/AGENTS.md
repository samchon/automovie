# Physics

`@automovie/physics` owns physical laws, continuous collision and clearance certification, contact mechanics, constrained solves, cloth material laws, soft-body dynamics and fluid simulation over compiled shapes. Static narrowphase queries belong to `@automovie/geometry`, timing to `@automovie/kinematics`, and sessions and stores to `@automovie/compiler`.

| Task | Skill |
| --- | --- |
| Write or change a service or public function, or its evidence statement | [Contracts](.agents/skills/contracts/SKILL.md) |
| Project constraints, certify contact and clearance, calibrate cloth or integrate dynamics | [Dynamics](.agents/skills/dynamics/SKILL.md) |
| Verify laws, clearance certificates, stability or solver cost | [Verification](.agents/skills/verification/SKILL.md) |
| Certify signs or roots, or solve a linear system | [Numerics](../geometry/.agents/skills/numerics/SKILL.md) |

- [State each law](.agents/skills/contracts/clauses.md#no-subject-knowledge) over shapes, masses, joints, materials, contacts and loads that the caller supplies, gravity included.
- Give each kind of matter one solver: sheets, cords, volumes and rigid bodies. A garment, a rope or a wheel is data for it, never a formula of its own.
- In shipped source, import implementation code only from the public root of `@automovie/geometry`, and no `node:` module or `three`. Never import `@automovie/compiler`, which injects its contracts.
