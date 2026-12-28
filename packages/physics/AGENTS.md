# Physics

`@automovie/physics` owns deterministic physical laws over compiled shapes: continuous clearance, contact mechanics, constrained solves, sheet, cord, volume and rigid-body solvers, particle and fluid dynamics, and wind and water loads.

- State every law over caller-supplied shapes, masses, joints, materials, contacts, loads and gravity under [no subject knowledge](.agents/skills/contracts/clauses.md#ownership-and-demand), with one general solver per matter kind under [mission boundaries](.agents/skills/mission/SKILL.md#boundaries-and-targets).
- Simulate only matter that no declared path, cycle, lag or constraint gives under [algorithmic strategy](.agents/skills/mission/SKILL.md#algorithmic-strategy), separate independent islands, and prune pairs with certified outward-rounded bounds before narrowphase or winding checks.
- Never weaken a tolerance, break conservation or add a subject-specific branch or tuned default; keep every collision, clearance and winding structure strictly request-scoped with [no module-level cache or `WeakMap`](../../.agents/skills/optimization/reuse.md#decide).
- Import implementation code only from the public root of `@automovie/geometry`, and never import `src/internal/`, `node:` or `three` in shipped source.

| Task | Skill |
| --- | --- |
| Check ownership, exclusions, unified-solver targets or algorithmic strategy | [Mission](.agents/skills/mission/SKILL.md) |
| Write or change a service, public function or evidence statement | [Contracts](.agents/skills/contracts/SKILL.md) |
| Project constraints, check contact and clearance, calibrate cloth, or follow or simulate loose matter | [Dynamics](.agents/skills/dynamics/SKILL.md) |
| Verify physical laws, dimensional scaling, clearance stability or operation counts | [Verification](.agents/skills/verification/SKILL.md) |
| Certify signs or roots, or solve a linear system | [Numerics](../geometry/.agents/skills/numerics/SKILL.md) |
