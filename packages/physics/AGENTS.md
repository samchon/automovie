# Physics

`@automovie/physics` owns deterministic physical laws over compiled shapes. [Geometry owns static queries](.agents/skills/mission/ownership.md).

- Use [one general solver per kind of matter](.agents/skills/mission/solvers.md) with caller-supplied inputs.
- Preserve [conservation laws and requested tolerances](.agents/skills/mission/solvers.md#parameters).
- [Simulate](.agents/skills/mission/solvers.md#choose-the-response) only what declared motion cannot supply.
- [Separate independent groups](.agents/skills/dynamics/simulation.md#coupling).
- [Bound contact](.agents/skills/dynamics/clearance.md) before narrowphase or winding tests.
- Keep collision, clearance and winding structures [request-scoped](../../.agents/skills/optimization/reuse.md#decide).
- In shipped code, import external implementations only from [Geometry's public root](.agents/skills/mission/ownership.md#shipped-source).

| Task | Skill |
| --- | --- |
| Check package boundaries or choose a solver | [Mission](.agents/skills/mission/SKILL.md) |
| Write or change a service, public function or evidence statement | [Contracts](.agents/skills/contracts/SKILL.md) |
| Project constraints, check contact and clearance, calibrate cloth, or follow or simulate loose parts | [Dynamics](.agents/skills/dynamics/SKILL.md) |
| Certify signs or roots, solve a linear system or reproduce draws | [Determinism](.agents/skills/dynamics/SKILL.md#determinism) |
| Verify physical laws, dimensional scaling, clearance or operation counts | [Verification](.agents/skills/verification/SKILL.md) |
