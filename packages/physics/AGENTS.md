# Physics

`@automovie/physics` owns AutoMovie's physical laws, continuous collision and clearance certification, contact mechanics, constrained solves, garment and cloth barriers, soft-body dynamics and fluid simulation over compiled shapes. Every physical service returns its achieved state, residuals, witnesses and termination as explicit data, never masking a clamp, missed contact or exhausted budget behind a pose.

Follow [compiler ownership](../../.agents/skills/project/SKILL.md#compiler-ownership) and the [development workflow](../../.agents/skills/development/workflow.md). Import shared types from `@automovie/interface`. The compiler injects query registration and read operations. Never import its runtime. Import implementation code only through the public roots of `@automovie/geometry`.

| Task | Skill |
| --- | --- |
| Solve chains, project constraints, certify contact and clearance or integrate rigid, cloth, soft-body or fluid dynamics | [Dynamics](.agents/skills/dynamics/SKILL.md) |
| Verify physical laws, continuous clearance certificates, stability and measured solver cost | [Verification](.agents/skills/verification/SKILL.md) |
| Certify binary64 signs, enclosures, roots or tolerances | [Numerics](../geometry/.agents/skills/numerics/SKILL.md) |
| Choose closed forms over solves or simulations, or measure cost | [Optimization](../../.agents/skills/optimization/SKILL.md) |

Keep calculations deterministic. Take all inputs explicitly and leave reuse decisions to the compiler database. Trace each result to a caller and verify each physical law and numerical coefficient against its source implementation and tests before changing it.

Run focused suites from the workspace root with `pnpm --filter @automovie/physics test <path>`. Use the shared [type check](../../.agents/skills/development/testing/SKILL.md#type-checking).
