# Assign a calculation

Compute only drawing data in Render. Use `@automovie/compiler` to request compiled scene state and the domain results it depends on.

Report missing calculations to their owner. When implementation is in scope, follow the [SDK handoff](../../../../compiler/.agents/skills/mission/ownership.md#missing-capabilities) through the affected readers.

| Responsibility | Owner |
| --- | --- |
| Shapes, static queries and skin binding | `@automovie/geometry` |
| Camera optics and edit timing | `@automovie/film` |
| Poses and motion schedules | `@automovie/kinematics` |
| Query orchestration, sessions and reuse | `@automovie/compiler` |
| Collision, continuous clearance and contact mechanics | `@automovie/physics` |
| Interactive inspector controls, canvas mounting, transport and Web Audio | `@automovie/viewer` |
| Media encoding, decoding and export loss measurement | `@automovie/exchange` |
| Serving pages and managing files and processes | `@automovie/host` |

## Physical verdicts

Supply placed parts and declared tolerances to the physical queries. Leave physical searches and binary64 decisions on penetration and contact acceptance to `@automovie/physics`. Preserve witnesses and findings. Distinguish unchecked pairs and undecided intervals from accepted ones. Never infer clearance between frames from frame observations alone.

Report display or GPU binary32 rounding and mesh excess over a solid only as drawing observations. Never use them to declare a physical error or widen a penetration allowance.
