# Physics

`@automovie/physics` owns AutoMovie's physical laws, continuous collision and clearance certification, contact mechanics, constrained solves, cloth material laws, soft-body dynamics and fluid simulation over compiled shapes. Static narrowphase queries belong to `@automovie/geometry`, timing to `@automovie/kinematics`, and sessions and stores to `@automovie/compiler`.

Apply these rules to every change in the package.

- Keep the [engine general](../../.agents/skills/project/SKILL.md#general-engine) by [stating each law](.agents/skills/contracts/clauses.md#no-subject-knowledge) over shapes, masses, joints, materials, contacts and loads that the caller supplies.
- [Name](.agents/skills/contracts/clauses.md#no-subject-knowledge) no parameter, branch or table after an action, a body part, a species or a garment piece.
- Follow [compiler ownership](../../.agents/skills/project/SKILL.md#compiler-ownership) when declaring, computing or consuming a value.
- Import implementation code only through the public root of `@automovie/geometry`, under the [package boundaries](../../.agents/skills/project/SKILL.md#packages).
- Choose and stage each calculation under [optimization](../../.agents/skills/optimization/SKILL.md).
- Where an open-source implementation exists, cite the implementation and tests that the optimization research read for each domain algorithm, solver and numerical coefficient, with its revision and source location, under [evidence](../../.agents/skills/development/foreign-source.md#evidence).

| Task | Skill |
| --- | --- |
| Write or change a service or public function, or its evidence statement | [Contracts](.agents/skills/contracts/SKILL.md) |
| Project constraints, certify contact and clearance, calibrate cloth or integrate rigid, cloth, soft-body or fluid dynamics | [Dynamics](.agents/skills/dynamics/SKILL.md) |
| Verify physical laws, continuous clearance certificates, stability and measured solver cost | [Verification](.agents/skills/verification/SKILL.md) |
| Certify binary64 signs, enclosures or roots, solve a linear system or draw reproducible values | [Numerics](../geometry/.agents/skills/numerics/SKILL.md) |
