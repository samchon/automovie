# Physics

`@automovie/physics` owns AutoMovie's physical laws, continuous collision and clearance certification, contact mechanics, constrained solves, garment and cloth barriers, soft-body dynamics and fluid simulation over compiled shapes.

Follow [compiler ownership](../../.agents/skills/project/SKILL.md#compiler-ownership), the [package boundaries](../../.agents/skills/project/SKILL.md#packages) and the [development workflow](../../.agents/skills/development/workflow.md). Import implementation code only through the public root of `@automovie/geometry`.

| Task | Skill |
| --- | --- |
| Project constraints, certify contact and clearance or integrate rigid, cloth, soft-body or fluid dynamics | [Dynamics](.agents/skills/dynamics/SKILL.md) |
| Verify physical laws, continuous clearance certificates, stability and measured solver cost | [Verification](.agents/skills/verification/SKILL.md) |
| Certify binary64 signs, enclosures, roots or tolerances | [Numerics](../geometry/.agents/skills/numerics/SKILL.md) |
| Choose closed forms over solves or simulations, or measure cost | [Optimization](../../.agents/skills/optimization/SKILL.md) |

Follow the [order rule](../../.agents/skills/optimization/work.md#order), [evidence](../../.agents/skills/project/SKILL.md#evidence) and [repair](../../.agents/skills/development/repair.md#before-editing) for every calculation.

Run focused suites under the [local run rules](../../.agents/skills/development/testing/running.md#local-runs). Use the [test ttsc watch](../../.agents/skills/development/testing/SKILL.md#type-checking).
