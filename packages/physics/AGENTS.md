# Physics

AutoMovie is an animator. Use `@automovie/physics` for [geometric measurements](.agents/skills/mission/ownership.md) on supplied paths. Leave animation to Kinematics.

- [Keep simulation out of animation](.agents/skills/mission/solvers.md#choose-the-response), including failure and recovery.
- Preserve [relative attachments](.agents/skills/dynamics/simulation.md#coupling) and authored timing.
- [Bound requested clearance](.agents/skills/dynamics/clearance.md) before narrowphase or winding tests.
- Keep mutable collision, clearance and winding state [request-scoped](../../.agents/skills/optimization/reuse.md#decide).
- In shipped code, import external implementations only from [Geometry's public root](.agents/skills/mission/ownership.md#shipped-source).

| Task | Skill |
| --- | --- |
| Check package boundaries or choose inputs | [Mission](.agents/skills/mission/SKILL.md) |
| Write, change or review a service, public function, method or evidence statement | [Contracts](.agents/skills/contracts/SKILL.md) |
| Check placement, clearance and attachment continuity | [Dynamics](.agents/skills/dynamics/SKILL.md) |
| Certify signs or roots, solve a linear system or reproduce draws | [Determinism](.agents/skills/dynamics/SKILL.md#determinism) |
| Verify geometric results, dimensional scaling, clearance or operation counts | [Verification](.agents/skills/verification/SKILL.md) |
